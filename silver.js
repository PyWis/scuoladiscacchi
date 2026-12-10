importScripts("engine.js");
onmessage = function (e) {
  var d = e.data;
  var r = analyze(d.s, d.cfg, d.keys);
  postMessage({ r: r });
};
