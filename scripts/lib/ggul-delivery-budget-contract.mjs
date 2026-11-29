import ts from 'typescript';

// HTTP still finishes below the edge deadline. Its shared lock must also cover
// a queue consumer, otherwise an HTTP retry can steal an in-flight queue wave.
export function deliveryBudgetIssues({ httpBudgetMs, edgeDeadlineMs, lockTtlMs, queueBudgetMs, queueLeaseMs }) {
  const issues = [];
  if (!(Number.isFinite(httpBudgetMs) && httpBudgetMs > 0 && httpBudgetMs <= 85000 && edgeDeadlineMs - httpBudgetMs >= 15000)) issues.push('HTTP budget must stay within 85 seconds and reserve at least 15 seconds');
  if (queueBudgetMs !== 240000) issues.push('Queue generation budget must be 240 seconds');
  if (queueLeaseMs !== queueBudgetMs + 90000 || lockTtlMs !== queueLeaseMs) issues.push('Shared lease must cover queue generation plus 90 seconds for persistence');
  return issues;
}

export function timeoutAssignmentIssues(source, variable, { functionName = '', property = false } = {}) {
  const ast = ts.createSourceFile('route.js', source, ts.ScriptTarget.Latest, true);
  const issues = [], declarations = [];
  const imported = (name, module) => ast.statements.some(node => ts.isImportDeclaration(node)
    && node.moduleSpecifier.text === module && node.importClause?.namedBindings?.elements?.some(entry => entry.name.text === name && (entry.propertyName?.text || entry.name.text) === name));
  const call = (node, name) => node && ts.isCallExpression(node) && node.expression.getText(ast) === name;
  const clamp = node => call(node, 'clampSyncLlmTimeoutMs')
    || (call(node, 'Math.min') && node.arguments.some(clamp));
  const visit = node => {
    if ((property ? ts.isPropertyAssignment(node) : ts.isVariableDeclaration(node)) && node.name.getText(ast) === variable) declarations.push(node);
    ts.forEachChild(node, visit);
  };
  const scope = functionName ? ast.statements.find(node => ts.isFunctionDeclaration(node) && node.name?.text === functionName) : ast;
  if (scope) visit(scope);
  if (!imported('clampSyncLlmTimeoutMs', '../lib/sync-llm-timeout.js')) issues.push('Missing canonical HTTP clamp import');
  if (!declarations.length) issues.push('Missing timeout declaration: ' + variable);
  for (const declaration of declarations) {
    const init = declaration.initializer;
    const queued = call(init, 'ggulNativeTimeoutMs');
    const safe = queued
      ? imported('ggulNativeTimeoutMs', '../lib/ggul-native-delivery.js') && init.arguments.length === 2 && clamp(init.arguments[1])
      : clamp(init);
    if (!safe) issues.push(variable + ' must clamp its HTTP branch; only the queue helper can extend it');
  }
  return issues;
}
