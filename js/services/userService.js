(function (global) {
  "use strict";
  var KEY = "ac_users";
  function all() {
    var users = global.ACStorage.read(KEY, []);
    return Array.isArray(users) ? users.filter(valid) : [];
  }
  function valid(user) {
    return (
      user &&
      typeof user.name === "string" &&
      typeof user.email === "string" &&
      ["student", "alumni", "admin"].includes(user.role)
    );
  }
  function find(email) {
    return (
      all().find(function (user) {
        return (
          user.email.toLowerCase() ===
          String(email || "")
            .trim()
            .toLowerCase()
        );
      }) || null
    );
  }
  function create(user) {
    var users = all();
    var email = String(user.email || "")
      .trim()
      .toLowerCase();
    if (find(email)) return { ok: false, reason: "exists" };
    var clean = {
      name: String(user.name || "").trim(),
      email: email,
      role: user.role,
    };
    if (!clean.name || !["student", "alumni"].includes(clean.role))
      return { ok: false, reason: "invalid" };
    users.push(clean);
    global.ACStorage.write(KEY, users);
    return { ok: true, user: clean };
  }
  function seed() {
    if (!global.ACStorage.read(KEY, null) && global.ACDemoData)
      global.ACStorage.write(KEY, global.ACDemoData.users);
  }
  global.ACUserService = { all: all, find: find, create: create, seed: seed };
})(window);
