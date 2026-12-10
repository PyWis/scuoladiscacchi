importScripts('engine.js');
onmessage=function(e){var d=e.data;var r=analyze(d.s,d.cfg);postMessage({id:d.id,r:r})};
