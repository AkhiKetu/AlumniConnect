(function () {
  "use strict";
  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, function (char) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      }[char];
    });
  }
  function route(user) {
    location.replace(ACAuth.dashboardPath(user.role));
  }
  function error(form, key, message) {
    var node = form.querySelector('[data-error-for="' + key + '"]');
    if (node) node.textContent = message;
    var field = form.elements[key];
    if (field instanceof RadioNodeList) {
      Array.prototype.forEach.call(field, function (radio) {
        radio.setAttribute("aria-invalid", String(Boolean(message)));
      });
    } else if (field && field.setAttribute) {
      field.setAttribute("aria-invalid", String(Boolean(message)));
    }
  }
  function clear(form) {
    form.querySelectorAll(".field-error").forEach(function (node) {
      node.textContent = "";
    });
  }
  function status(form, message, kind) {
    var node = form.querySelector("[data-form-status]");
    if (!node) return;
    node.textContent = message || "";
    node.classList.toggle("is-error", kind === "error");
    node.classList.toggle("is-success", kind === "success");
  }
  function loading(form, active, message) {
    var button = form.querySelector(".auth-submit");
    if (!button) return;
    button.disabled = active;
    button.classList.toggle("is-loading", active);
    var label = button.querySelector(".button-label");
    if (label) {
      if (active) {
        button.setAttribute("data-original-label", label.textContent);
        label.textContent = message;
      } else {
        label.textContent =
          button.getAttribute("data-original-label") || label.textContent;
        button.removeAttribute("data-original-label");
      }
    }
  }
  function fieldValue(form, name) {
    var field = form.elements[name];
    if (!field) return "";
    if (field instanceof RadioNodeList) return field.value;
    return field.value.trim();
  }
  function validateLoginEmail(form, showEmpty) {
    var email = fieldValue(form, "email").toLowerCase();
    if (!email && !showEmpty) {
      error(form, "email", "");
      return false;
    }
    if (!validEmail(email)) {
      error(form, "email", "Enter a valid email address.");
      return false;
    }
    error(form, "email", "");
    return true;
  }
  function validateRegistration(form, showEmpty) {
    var okay = true;
    var name = fieldValue(form, "name");
    var email = fieldValue(form, "email").toLowerCase();
    var role = fieldValue(form, "role");
    if (!name && !showEmpty) {
      error(form, "name", "");
    } else if (name.length < 2) {
      error(form, "name", "Enter your name (at least 2 characters).");
      okay = false;
    } else {
      error(form, "name", "");
    }
    if (!email && !showEmpty) {
      error(form, "email", "");
    } else if (!validEmail(email)) {
      error(form, "email", "Enter a valid email address.");
      okay = false;
    } else {
      error(form, "email", "");
    }
    if (!role) {
      error(form, "role", showEmpty ? "Choose student or alumni." : "");
      if (showEmpty) okay = false;
    } else {
      error(form, "role", "");
    }
    return okay;
  }
  function routeAfterFeedback(form, user, message) {
    status(form, message, "success");
    loading(form, true, "Opening your space…");
    window.setTimeout(function () {
      route(user);
    }, 450);
  }
  function validEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }
  document.addEventListener("DOMContentLoaded", function () {
    if (window.ACUserService) ACUserService.seed();
    var user = ACAuth.current();
    var leaf = location.pathname.toLowerCase();
    if (
      (leaf.endsWith("/auth/login.html") ||
        leaf.endsWith("/auth/register.html")) &&
      user
    ) {
      route(user);
      return;
    }
    var guard = document.body.getAttribute("data-guard");
    if (guard && (!user || user.role !== guard)) {
      location.replace("../auth/login.html");
      return;
    }
    document.querySelectorAll("[data-user-name]").forEach(function (node) {
      node.textContent = escapeHTML(user ? user.name : "friend");
    });
    document.querySelectorAll("[data-logout]").forEach(function (button) {
      button.addEventListener("click", function () {
        ACAuth.logout();
        location.replace("../index.html");
      });
    });
    var toggle = document.querySelector(".nav-toggle");
    if (toggle) {
      toggle.addEventListener("click", function () {
        var owner = toggle.closest(".site-header, .dashboard-sidebar");
        var nav = owner && owner.querySelector("nav");
        if (!nav) return;
        var open = toggle.getAttribute("aria-expanded") !== "true";
        toggle.setAttribute("aria-expanded", String(open));
        nav.classList.toggle("is-open", open);
      });
    }
    var login = document.querySelector("[data-login-form]");
    if (login) {
      var loginEmail = login.elements.email;
      loginEmail.addEventListener("input", function () {
        status(login, "", "");
        validateLoginEmail(login, false);
      });
      loginEmail.addEventListener("blur", function () {
        if (loginEmail.value.trim()) validateLoginEmail(login, true);
      });
      document.querySelectorAll("[data-demo-email]").forEach(function (button) {
        button.addEventListener("click", function () {
          loginEmail.value = button.getAttribute("data-demo-email");
          status(login, "", "");
          validateLoginEmail(login, true);
          loginEmail.focus();
        });
      });
      login.addEventListener("submit", function (event) {
        event.preventDefault();
        clear(login);
        status(login, "", "");
        var email = fieldValue(login, "email").toLowerCase();
        if (!validateLoginEmail(login, true)) {
          status(login, "Check the email address and try again.", "error");
          login.elements.email.focus();
          return;
        }
        var found = window.ACUserService && ACUserService.find(email);
        if (!found) {
          error(
            login,
            "email",
            "No demo account found for this email. Use student@demo.edu, alumni@demo.edu or admin@demo.edu.",
          );
          status(login, "We couldn’t find that account.", "error");
          login.elements.email.focus();
          return;
        }
        if (!ACAuth.set(found)) {
          status(login, "We couldn’t start your session. Please try again.", "error");
          return;
        }
        routeAfterFeedback(login, found, "Email accepted. Opening your dashboard…");
      });
      var resetOpen = document.querySelector("[data-reset-open]");
      var resetConfirmation = document.querySelector("[data-reset-confirmation]");
      var resetStatus = document.querySelector("[data-reset-status]");
      if (resetOpen && resetConfirmation) {
        var resetCancel = document.querySelector("[data-reset-cancel]");
        var resetConfirm = document.querySelector("[data-reset-confirm]");
        resetOpen.addEventListener("click", function () {
          resetConfirmation.hidden = false;
          if (resetStatus) resetStatus.textContent = "";
          if (resetCancel) resetCancel.focus();
        });
        if (resetCancel)
          resetCancel.addEventListener("click", function () {
            resetConfirmation.hidden = true;
            resetOpen.focus();
          });
        if (resetConfirm)
          resetConfirm.addEventListener("click", function () {
            ACStorage.remove("ac_users");
            ACStorage.remove("ac_session");
            ACUserService.seed();
            resetConfirmation.hidden = true;
            if (resetStatus) {
              resetStatus.textContent =
                "Demo data reset. The three starter accounts are ready.";
              resetStatus.classList.add("is-success");
            }
            login.reset();
            clear(login);
            status(login, "", "");
            resetOpen.focus();
          });
      }
    }
    var register = document.querySelector("[data-register-form]");
    if (register) {
      ["name", "email"].forEach(function (key) {
        var field = register.elements[key];
        field.addEventListener("input", function () {
          status(register, "", "");
          validateRegistration(register, false);
        });
        field.addEventListener("blur", function () {
          if (field.value.trim()) validateRegistration(register, false);
        });
      });
      register.querySelectorAll('input[name="role"]').forEach(function (field) {
        field.addEventListener("change", function () {
          status(register, "", "");
          validateRegistration(register, false);
        });
      });
      register.addEventListener("submit", function (event) {
        event.preventDefault();
        clear(register);
        status(register, "", "");
        var name = fieldValue(register, "name");
        var email = fieldValue(register, "email").toLowerCase();
        var role = fieldValue(register, "role");
        if (!validateRegistration(register, true)) {
          status(register, "Review the highlighted fields to continue.", "error");
          var firstInvalid = register.querySelector(
            ".field-error:not(:empty)",
          );
          if (firstInvalid && firstInvalid.dataset.errorFor === "role") {
            register.querySelector('input[name="role"]').focus();
          } else if (firstInvalid) {
            var invalidField = register.elements[firstInvalid.dataset.errorFor];
            if (invalidField && invalidField.focus) invalidField.focus();
          }
          return;
        }
        loading(register, true, "Creating your profile…");
        var result = ACUserService.create({
          name: name,
          email: email,
          role: role,
        });
        if (!result.ok) {
          loading(register, false);
          error(
            register,
            "email",
            result.reason === "exists"
              ? "An account with this email already exists."
              : "Please check your details and try again.",
          );
          status(
            register,
            result.reason === "exists"
              ? "That email already has a profile."
              : "We couldn’t save your profile. Try again.",
            "error",
          );
          if (result.reason === "exists") register.elements.email.focus();
          return;
        }
        if (!ACAuth.set(result.user)) {
          loading(register, false);
          status(register, "We couldn’t start your session. Please try again.", "error");
          return;
        }
        routeAfterFeedback(
          register,
          result.user,
          "Your profile is ready. Opening your dashboard…",
        );
      });
    }
    var contact = document.querySelector("[data-contact-form]");
    if (contact)
      contact.addEventListener("submit", function (event) {
        event.preventDefault();
        clear(contact);
        var values = {
            name: contact.elements.name.value.trim(),
            email: contact.elements.email.value.trim(),
            message: contact.elements.message.value.trim(),
          },
          okay = true;
        Object.keys(values).forEach(function (key) {
          if (!values[key]) {
            error(contact, key, "Please complete this field.");
            okay = false;
          }
        });
        if (values.email && !validEmail(values.email)) {
          error(contact, "email", "Enter a valid email address.");
          okay = false;
        }
        if (okay)
          contact.querySelector(".form-status").textContent =
            "Thanks, " +
            escapeHTML(values.name) +
            ". Your message has been recorded in this demo.";
      });
  });
})();
