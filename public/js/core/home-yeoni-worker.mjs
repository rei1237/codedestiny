import { createHumanTimeline } from './home-yeoni-motion.mjs?v=build-d4d0888f7386';

let player;
self.onmessage = ({ data }) => {
  if (data.surface) {
    const { surface, images } = data;
    try {
      if (typeof requestAnimationFrame !== 'function') throw Error('Worker animation unavailable');
      player = createHumanTimeline(surface, images[0], images[1], () => self.postMessage('lost'));
      self.postMessage('ready');
    } catch {
      self.postMessage('lost');
    } finally {
      images.forEach(image => image.close());
    }
  } else if (data.stop) {
    player.stop();
  } else {
    player.play(data.action, () => self.postMessage(data.serial));
  }
};
