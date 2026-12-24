(function (global) {
  "use strict";
  var SESSION = "ac_session";
  function safeUser(user) {
    if (
      !user ||
      typeof user !== "object" ||
      !["student", "alumni", "admin"].includes(user.role) ||
      typeof user.email !== "string" ||
      typeof user.name !== "string"
    )
      return null;
    return { name: user.name, email: user.email, role: user.role };
  }
  function current() {
    return safeUser(global.ACStorage.read(SESSION, null));
  }
  function set(user) {
    var safe = safeUser(user);
    if (!safe) return false;
    global.ACStorage.write(SESSION, safe);
    return true;
  }
  function logout() {
    global.ACStorage.remove(SESSION);
  }
  function path(role) {
    return "../" + role + "/dashboard.html";
  }
  function dashboardPath(role) {
    var base = location.pathname.split("/").filter(Boolean);
    return base.length > 1 &&
      ["auth", "student", "alumni", "admin"].includes(base[base.length - 2])
      ? path(role)
      : role + "/dashboard.html";
  }
  function redirect(user) {
    location.replace(dashboardPath(user.role));
  }
  global.ACAuth = {
    current: current,
    set: set,
    logout: logout,
    dashboardPath: dashboardPath,
    redirect: redirect,
  };
})(window);
