(function (global) {
  "use strict";
  var memory = {};
  function read(key, fallback) {
    try {
      var raw = global.localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (error) {
      return fallback;
    }
  }
  function write(key, value) {
    try {
      global.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      memory[key] = value;
      return false;
    }
  }
  function remove(key) {
    try {
      global.localStorage.removeItem(key);
    } catch (error) {}
    delete memory[key];
  }
  global.ACStorage = { read: read, write: write, remove: remove };
})(window);
