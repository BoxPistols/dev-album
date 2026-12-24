// Nuxtの関数のまね。枠の中では「#imports」というファイルとして動く（module・exports・requireはpreview-runtime.jsが渡す）。
// 書いたserver/api/のファイルを、サーバーを立てずに、その場で呼び出して返す。
// 本物との違い: 通信も、サーバー側での描画もしない。応答は、状態の移り変わりが見えるように遅らせる。
"use strict";
var vue = require("vue");
var LATENCY = 700;
var METHOD = /\.(get|post|put|patch|delete)$/;

/** server/api/users/[id].get.ts → { method: "GET", parts: ["api", "users", "[id]"] } */
function routeOf(name) {
  if (!/^server\/(api|routes)\/.+\.ts$/.test(name)) return null;
  var path = name.replace(/^server\/(?:routes\/)?/, "").replace(/\.ts$/, "");
  var method = path.match(METHOD);
  var parts = path.replace(METHOD, "").split("/");
  if (parts[parts.length - 1] === "index") parts.pop();
  return {
    name: name,
    method: method && method[1].toUpperCase(),
    parts: parts,
  };
}
function paramsOf(route, segments) {
  if (route.parts.length !== segments.length) return null;
  var params = {};
  for (var i = 0; i < segments.length; i++) {
    var dynamic = route.parts[i].match(/^\[(\w+)\]$/);
    if (dynamic) params[dynamic[1]] = decodeURIComponent(segments[i]);
    else if (route.parts[i] !== segments[i]) return null;
  }
  return params;
}

function httpError(options) {
  var given = typeof options === "string" ? { message: options } : options;
  var status = given.status || given.statusCode || 500;
  var text = given.statusText || given.statusMessage || given.message || "";
  var error = new Error(given.message || text || "Server Error");
  error.statusCode = status;
  error.status = status;
  error.statusMessage = text;
  error.statusText = text;
  error.data = given.data;
  error.isHttpError = true;
  return error;
}

function handle(method, path, query, body) {
  var routes = window.__VUE_PREVIEW__.modules
    .map(function (module) {
      return routeOf(module.name);
    })
    .filter(Boolean)
    // 決まった名前のファイルを、[id]のようなファイルより先に当てる
    .sort(function (a, b) {
      return (
        a.parts.join("/").split("[").length -
        b.parts.join("/").split("[").length
      );
    });
  var segments = path.split("/").filter(Boolean);
  var known = false;
  for (var i = 0; i < routes.length; i++) {
    var params = paramsOf(routes[i], segments);
    if (!params) continue;
    known = true;
    if (routes[i].method && routes[i].method !== method) continue;
    var handler = window.__vuePreviewLoad(routes[i].name).default;
    var event = {
      method: method,
      path: path,
      context: { params: params },
      __query: query,
      __body: body,
      __status: 200,
    };
    return Promise.resolve(handler(event)).then(function (value) {
      return { status: event.__status, value: value };
    });
  }
  throw known
    ? httpError({ status: 405, statusText: "Method Not Allowed" })
    : httpError({ status: 404, statusText: "Page not found: " + path });
}

function plain(source) {
  var result = {};
  Object.keys(source || {}).forEach(function (key) {
    var value = vue.toValue(source[key]);
    // クエリの値は、URLに載るので文字列になる。undefinedは送られない
    if (value !== undefined) result[key] = String(value);
  });
  return result;
}

async function request(url, options) {
  var method = ((options && options.method) || "GET").toUpperCase();
  var parts = String(url).split("?");
  var query = Object.assign(
    Object.fromEntries(new URLSearchParams(parts[1] || "")),
    plain(options && (options.query || options.params)),
  );
  await new Promise(function (resolve) {
    setTimeout(resolve, LATENCY);
  });
  try {
    var response = await handle(
      method,
      parts[0],
      query,
      options && JSON.parse(JSON.stringify(options.body || null)),
    );
    console.log("サーバー: " + method + " " + url + " → " + response.status);
    // JSONにして送り、受け取った側で読み直す
    return response.value === undefined
      ? undefined
      : JSON.parse(JSON.stringify(response.value));
  } catch (error) {
    var status = error.statusCode || 500;
    var text = error.isHttpError ? error.statusMessage : "Server Error";
    console.log("サーバー: " + method + " " + url + " → " + status);
    var failure = httpError({
      status: status,
      statusText: text,
      message:
        "[" + method + '] "' + url + '": ' + status + (text ? " " + text : ""),
      data: error.data,
    });
    failure.name = "FetchError";
    throw failure;
  }
}

/** urlとqueryにrefを渡すと、値が変わるたびに取り直す */
function useFetch(url, options) {
  var settings = options || {};
  // 取る前と、失敗したあとの値
  var initial = function () {
    return settings.default ? vue.unref(settings.default()) : undefined;
  };
  var data = vue.ref(initial());
  var error = vue.ref(undefined);
  var status = vue.ref("idle");
  var latest = 0;
  var execute = async function () {
    var turn = ++latest;
    status.value = "pending";
    try {
      var value = await request(vue.toValue(url), settings);
      if (turn !== latest) return;
      data.value = settings.transform ? settings.transform(value) : value;
      error.value = undefined;
      status.value = "success";
    } catch (reason) {
      if (turn !== latest) return;
      data.value = initial();
      error.value = reason;
      status.value = "error";
    }
  };
  var result = {
    data: data,
    error: error,
    status: status,
    pending: vue.computed(function () {
      return status.value === "pending";
    }),
    refresh: execute,
    execute: execute,
    clear: function () {
      latest++;
      data.value = initial();
      error.value = undefined;
      status.value = "idle";
    },
  };
  var first = settings.immediate === false ? Promise.resolve() : execute();
  if (settings.watch !== false) {
    vue.watch(
      function () {
        return JSON.stringify([vue.toValue(url), plain(settings.query)]);
      },
      function () {
        // immediate: falseでは、1度取るまで、自動では取り直さない
        var waiting =
          settings.immediate === false &&
          data.value === undefined &&
          status.value !== "pending";
        if (!waiting) execute();
      },
    );
  }
  // awaitしても、しなくても使える
  return Object.assign(
    first.then(function () {
      return result;
    }),
    result,
  );
}

exports.useFetch = useFetch;
exports.$fetch = request;
exports.defineEventHandler = function (handler) {
  return handler;
};
exports.getQuery = function (event) {
  return event.__query;
};
exports.readBody = function (event) {
  return Promise.resolve(event.__body);
};
exports.getRouterParam = function (event, name) {
  return event.context.params[name];
};
exports.createError = httpError;
exports.setResponseStatus = function (event, status) {
  event.__status = status;
};
