/**
 * Answer-first result layout. When true, every result screen renders the
 * conclusion and interpretation body first and moves chart tables,
 * calculation evidence and reading notes into closed references after it.
 * Stored text and charts are unchanged; only render order and collapse state.
 *
 * Exception: when the chart is the result itself (the human design body graph),
 * the chart stays open above the reading and only its number tables collapse.
 */
export const ANSWER_FIRST_LAYOUT_V1 = true;
