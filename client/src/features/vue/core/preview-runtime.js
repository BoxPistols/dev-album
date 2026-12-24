// 枠（iframe）の中で動く土台。変換済みのファイルをつないでアプリを立ち上げ、様子を親のページへ知らせる。
// 親のページのコードからは使わず、preview-html.tsが中身の文字列をHTMLに入れる。型検査の対象にしないので、処理は短く保つ。
(function (w) {
  "use strict";
  var config = w.__VUE_PREVIEW__;
  var doc = w.document;
  var post = function (message) {
    w.parent.postMessage({ vuePreview: config.id, message: message }, "*");
  };

  // ── 学習記録と混ざらないよう、保存場所を枠の中だけのものに替える ──
  ["localStorage", "sessionStorage"].forEach(function (name) {
    var data = new Map();
    var storage = {
      getItem: function (key) {
        return data.has(String(key)) ? data.get(String(key)) : null;
      },
      setItem: function (key, value) {
        data.set(String(key), String(value));
      },
      removeItem: function (key) {
        data.delete(String(key));
      },
      clear: function () {
        data.clear();
      },
    };
    try {
      Object.defineProperty(w, name, { value: storage, configurable: true });
    } catch (e) {
      // 差し替えられない環境では、元の保存場所のまま動かす
    }
  });

  // ── 書き換えている途中の編集欄から、フォーカスを奪わない ──
  // focus()は、枠の中を触っているときだけ本当に移す。それ以外は、移る先に輪郭だけを出す
  var nativeFocus = w.HTMLElement.prototype.focus;
  w.HTMLElement.prototype.focus = function (options) {
    if (doc.hasFocus()) return nativeFocus.call(this, options);
    doc.querySelectorAll("[data-focus-mark]").forEach(function (el) {
      el.removeAttribute("data-focus-mark");
    });
    this.setAttribute("data-focus-mark", "");
  };

  // ── コンソールの出力を、親のページへ写す ──
  var show = function (value) {
    if (typeof value === "string") return value;
    if (value instanceof w.Error) return value.name + ": " + value.message;
    if (value === undefined) return "undefined";
    try {
      var text = JSON.stringify(w.Vue ? w.Vue.toRaw(value) : value);
      return text === undefined ? String(value) : text;
    } catch (e) {
      return String(value);
    }
  };
  ["log", "info", "warn", "error"].forEach(function (level) {
    var native = w.console[level].bind(w.console);
    w.console[level] = function () {
      var args = Array.prototype.slice.call(arguments);
      native.apply(null, args);
      var text = args.map(show).join(" ");
      // Vueが自分から出す案内は写さない
      if (/development build of Vue|<Suspense> is an experimental/.test(text)) {
        return;
      }
      // Vue Routerの注意は、VueのwarnHandlerを通らずにコンソールへ出る
      if (/^\[VUE_ROUTER_/.test(text)) {
        warn(text.split("\n")[0].replace(/^\[\w+\] /, ""));
        return;
      }
      post({
        type: "log",
        level: level === "info" ? "log" : level,
        text: text.slice(0, 500),
      });
    };
  });

  // ── 間違いの知らせ ──
  // ファイルごとに//# sourceURLを付けてあるので、スタックに「App.vue:12:5」の形で場所が出る
  var placeOf = function (stack) {
    var names = config.modules.map(function (m) {
      return m.name;
    });
    var rows = String(stack || "").split("\n");
    for (var i = 0; i < rows.length; i++) {
      var match = rows[i].match(/([\w.\-[\]/]+\.(?:vue|ts)):(\d+):\d+/);
      if (!match) continue;
      for (var j = 0; j < names.length; j++) {
        if (match[1] === names[j] || match[1].endsWith("/" + names[j])) {
          return { file: names[j], line: Number(match[2]) };
        }
      }
    }
    return {};
  };
  var booting = true;
  var failure = null;
  var detailOf = function (error, fallback) {
    var place = placeOf(error && error.stack);
    // 読み込んだ時点の構文エラーは、スタックに場所が無い
    if (!place.file && fallback) place = placeOf(fallback);
    return {
      message: error && error.message ? error.message : String(error),
      file: place.file,
      line: place.line,
    };
  };
  var report = function (error, fallback) {
    var detail = detailOf(error, fallback);
    if (booting) {
      failure = failure || detail;
      return;
    }
    post({ type: "error", error: detail });
  };
  w.addEventListener("error", function (event) {
    event.preventDefault();
    report(
      event.error || event.message,
      event.filename + ":" + event.lineno + ":" + event.colno,
    );
  });
  w.addEventListener("unhandledrejection", function (event) {
    event.preventDefault();
    report(event.reason);
  });
  var warned = new Set();
  var warn = function (message) {
    if (warned.has(message)) return;
    warned.add(message);
    post({ type: "warning", message: message });
  };

  // ── ファイルどうしのimport ──
  var factories = {};
  var cache = {};
  w.__vuePreviewDefine = function (name, factory) {
    factories[name] = factory;
  };
  var shortName = function (path) {
    return path.split("/").pop().replace(/\.ts$/, "");
  };
  var apps = [];

  /** createAppに、間違いの受け口と、描き終えたときの合図を付ける */
  var createApp = function () {
    var app = w.Vue.createApp.apply(null, arguments);
    app.config.errorHandler = function (error) {
      report(error);
    };
    app.config.warnHandler = function (message) {
      warn(message);
    };
    apps.push(app);
    return app;
  };

  /** ルーターの移動を、親のページのアドレス欄へ知らせる */
  var router = null;
  var createRouter = function (options) {
    router = w.VueRouter.createRouter(options);
    var stack = [];
    var index = -1;
    router.afterEach(function (to, from, failed) {
      if (failed) return;
      if (stack[index - 1] === to.fullPath && router.__moving === -1) index--;
      else if (stack[index + 1] === to.fullPath && router.__moving === 1)
        index++;
      else if (router.__replacing) stack[index] = to.fullPath;
      else {
        stack = stack.slice(0, index + 1);
        stack.push(to.fullPath);
        index++;
      }
      router.__moving = 0;
      router.__replacing = false;
      config.path = to.fullPath;
      post({
        type: "route",
        route: {
          path: to.fullPath,
          canBack: index > 0,
          canForward: index < stack.length - 1,
        },
      });
    });
    var replace = router.replace;
    router.replace = function (to) {
      router.__replacing = true;
      return replace.call(router, to);
    };
    return router;
  };
  // 枠にはURL欄が無いので、どの履歴を選んでも、メモリの中に置く
  var memoryHistory = function (base) {
    return w.VueRouter.createMemoryHistory(base);
  };

  var packages = {
    vue: function () {
      return Object.assign({}, w.Vue, { createApp: createApp });
    },
    "vue-router": function () {
      return Object.assign({}, w.VueRouter, {
        createRouter: createRouter,
        createWebHistory: memoryHistory,
        createWebHashHistory: memoryHistory,
      });
    },
    pinia: function () {
      return w.Pinia;
    },
  };
  var loadPackage = function (name) {
    if (!cache[name]) cache[name] = packages[name]();
    return cache[name];
  };
  var load = function (name) {
    if (packages[name]) return loadPackage(name);
    var target = shortName(name);
    var found = Object.keys(factories).find(function (key) {
      return key === name || shortName(key) === target;
    });
    if (!found) throw new Error("Cannot find module '" + name + "'");
    if (!cache[found]) {
      var module = { exports: {} };
      cache[found] = module;
      factories[found](module, module.exports, load);
    }
    return cache[found].exports;
  };
  w.__vuePreviewLoad = load;

  // ── 画面の様子 ──
  var clicks = 0;
  var inputs = 0;
  var root = function () {
    return doc.getElementById("app");
  };
  /** 見えている文字。v-showなどで消えている要素の中は数えない */
  var visibleText = function (node) {
    if (node.nodeType === 3) return node.data;
    if (node.nodeType !== 1) return "";
    if (node.style && node.style.display === "none") return "";
    if (node.tagName === "SCRIPT" || node.tagName === "STYLE") return "";
    return Array.prototype.map.call(node.childNodes, visibleText).join(" ");
  };
  var textNow = function () {
    // Teleportでbodyの直下に出した要素も数える
    return visibleText(doc.body).replace(/\s+/g, " ").trim();
  };
  var snapshot = function () {
    return {
      text: textNow().slice(0, 5000),
      html: root() ? root().innerHTML.slice(0, 20000) : "",
      clicks: clicks,
      inputs: inputs,
    };
  };
  var timer = 0;
  var changed = function () {
    if (booting || timer) return;
    timer = w.setTimeout(function () {
      timer = 0;
      post({ type: "snapshot", snapshot: snapshot() });
    }, 30);
  };
  doc.addEventListener(
    "click",
    function () {
      clicks++;
      changed();
    },
    true,
  );
  // RouterLinkは自分で遷移を止める。止まらなかったリンクは、枠の外へ出さずに行き先だけを知らせる
  doc.addEventListener("click", function (event) {
    var link = event.target.closest && event.target.closest("a[href]");
    if (!link || event.defaultPrevented) return;
    event.preventDefault();
    post({ type: "link", href: link.getAttribute("href") });
  });
  doc.addEventListener(
    "input",
    function () {
      inputs++;
      changed();
    },
    true,
  );
  // 枠の中には送信先が無いので、フォームの送信でページを移らせない
  doc.addEventListener("submit", function (event) {
    if (event.defaultPrevented) return;
    event.preventDefault();
    warn("Form submission canceled because the form is not handled");
  });

  // ── 立ち上げ ──
  var boot = function () {
    apps.forEach(function (app) {
      if (app._instance) app.unmount();
    });
    apps = [];
    cache = {};
    router = null;
    root().innerHTML = "";
    if (factories["main.ts"]) {
      load("main.ts");
      return;
    }
    var api = loadPackage("vue");
    var component = load(factories["app.vue"] ? "app.vue" : "App.vue").default;
    // Nuxtのまねをするときは、ページのawaitを待てるよう<Suspense>で包む（本物の<NuxtPage>も同じ）
    var page = factories["#imports"]
      ? {
          render: function () {
            return w.Vue.h(w.Vue.Suspense, null, {
              default: function () {
                return w.Vue.h(component);
              },
            });
          },
        }
      : component;
    var app = api.createApp(page);
    if (w.Pinia) app.use(loadPackage("pinia").createPinia());
    app.mount("#app");
  };
  var settle = function () {
    return new Promise(function (resolve) {
      w.setTimeout(function () {
        w.Vue.nextTick(resolve);
      }, 0);
    });
  };

  // ── 答え合わせ ──
  var wait = function (ms) {
    return new Promise(function (resolve) {
      w.setTimeout(resolve, ms);
    });
  };
  var isShown = function (element) {
    for (var node = element; node && node !== doc; node = node.parentNode) {
      if (node.style && node.style.display === "none") return false;
    }
    return true;
  };
  /** 文字の一致する、押せる要素。`css=`で始まるときは、選び方どおりに探す */
  var find = function (target) {
    if (target.indexOf("css=") === 0) {
      return doc.querySelector(target.slice(4));
    }
    var candidates = Array.prototype.filter.call(
      doc.querySelectorAll("button, a, label, summary, [role=button], option"),
      isShown,
    );
    var label = function (el) {
      return el.textContent.replace(/\s+/g, " ").trim();
    };
    return (
      candidates.find(function (el) {
        return label(el) === target;
      }) ||
      candidates.find(function (el) {
        return label(el).indexOf(target) >= 0;
      })
    );
  };
  var fail = function (detail) {
    throw { checkDetail: detail };
  };
  var act = async function (step) {
    if ("click" in step) {
      for (var i = 0; i < (step.times || 1); i++) {
        var button = find(step.click);
        if (!button) fail("「" + step.click + "」が画面に見つかりません");
        button.click();
        await settle();
      }
    } else if ("type" in step) {
      var field = find(step.type);
      if (!field) fail("入力する欄が画面に見つかりません");
      field.value = step.text;
      field.dispatchEvent(new w.Event("input", { bubbles: true }));
      field.dispatchEvent(new w.Event("change", { bubbles: true }));
      await settle();
    } else if ("press" in step) {
      w.dispatchEvent(
        new w.KeyboardEvent("keydown", { key: step.press, bubbles: true }),
      );
      await settle();
    } else if ("style" in step) {
      var styled = find(step.style);
      if (!styled) fail("スタイルを見る要素が画面に見つかりません");
      var value = w.getComputedStyle(styled).getPropertyValue(step.property);
      if (value !== step.is)
        fail(step.property + "は" + step.is + "のはずのところ、いまは" + value);
    } else if ("scoped" in step) {
      var marked = find(step.scoped);
      var hasMark =
        marked &&
        marked.getAttributeNames().some(function (name) {
          return name.indexOf("data-v-") === 0;
        });
      if (!hasMark) fail("要素に、scopedの目印（data-v-…）が付いていません");
    } else if ("wait" in step) {
      await wait(step.wait);
    } else if ("count" in step) {
      var found = doc.querySelectorAll(step.count.replace(/^css=/, "")).length;
      if (found !== step.is)
        fail(
          "数が" + step.is + "個のはずのところ、いまは" + found + "個あります",
        );
    } else {
      var area = step.in ? find(step.in) : doc.body;
      var text = area ? visibleText(area).replace(/\s+/g, " ").trim() : "";
      if ("see" in step && text.indexOf(step.see) < 0)
        fail(
          "「" +
            step.see +
            "」が画面に出ていません（いまの画面: " +
            (text.slice(0, 80) || "何も出ていません") +
            "）",
        );
      if ("notSee" in step && text.indexOf(step.notSee) >= 0)
        fail("「" + step.notSee + "」が画面に残っています");
    }
  };
  var runChecks = async function (checks) {
    var results = [];
    for (var i = 0; i < checks.length; i++) {
      booting = true;
      failure = null;
      try {
        boot();
        await settle();
        if (failure) throw { checkError: failure };
        booting = false;
        for (var j = 0; j < checks[i].steps.length; j++) {
          await act(checks[i].steps[j]);
        }
        results.push({ name: checks[i].name, ok: true });
      } catch (error) {
        results.push({
          name: checks[i].name,
          ok: false,
          detail: error.checkDetail,
          error: error.checkDetail
            ? undefined
            : error.checkError || detailOf(error),
        });
      }
      booting = false;
    }
    return results;
  };

  // ── 親のページからの操作 ──
  var go = function (direction) {
    if (!router) return;
    router.__moving = direction === "back" ? -1 : 1;
    router[direction]();
  };
  w.addEventListener("message", function (event) {
    var data = event.data && event.data.vuePreviewCommand;
    if (!data || event.source !== w.parent) return;
    if (data === "back" || data === "forward") go(data);
  });

  /** ファイルごとに別のscriptにする。行番号が、変換後のファイルの行とそろう */
  var define = function () {
    config.modules.forEach(function (module) {
      var script = doc.createElement("script");
      script.textContent =
        "__vuePreviewDefine(" +
        JSON.stringify(module.name) +
        ", function (module, exports, require) {" +
        module.code +
        "\n});\n//# sourceURL=" +
        module.name;
      doc.body.appendChild(script);
      script.remove();
    });
  };

  w.__vuePreviewStart = async function () {
    if (!w.Vue) {
      post({
        type: "failed",
        error: { message: "Vue (/vendor) could not be loaded" },
      });
      return;
    }
    try {
      define();
      if (config.checks) {
        post({ type: "checked", results: await runChecks(config.checks) });
        return;
      }
      boot();
    } catch (error) {
      report(error);
    }
    await settle();
    // 遅延読み込みのルートなど、描くまでにもう一巡かかるものを待つ
    await settle();
    booting = false;
    if (failure) {
      post({ type: "failed", error: failure });
      return;
    }
    new w.MutationObserver(changed).observe(doc.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
    });
    post({ type: "mounted", snapshot: snapshot() });
  };
  // 教材のテストが、枠の中で同じ操作をするために使う
  w.__vuePreviewAct = act;
  w.__vuePreviewGo = go;
})(window);
