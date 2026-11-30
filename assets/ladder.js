// © 2026 Neiil Apshankar. The Ladder: a study game for the Learn tabs (Politics Profile, AI Watchlist).
// Every module is a rung. Read it, take its climb quiz (2 of 3 right to pass), reach the next rung and a new rank.
// Points: 10 a right answer, combo x1.5 from the third right answer in a row and x2 from the fifth, +50 the first
// time a rung is climbed, +25 for a perfect climb, +5 per day of the study streak on the first climb of a day.
// Progress stays on this device (localStorage). No network calls.
(function () {
  "use strict";
  var dataEl = document.getElementById("guide-data");
  if (!dataEl) return;
  var G = JSON.parse(dataEl.textContent);
  if (G.game !== "ladder") return;
  var KEY = "pw-ladder:" + G.id;
  var BADGES = {
    first: ["First rung", "Climbed your first rung"],
    perfect: ["Perfect climb", "All answers right on a climb"],
    comeback: ["Comeback", "Passed a rung after missing it"],
    halfway: ["Halfway up", "Half the ladder climbed"],
    summit: ["Summit", "Every rung climbed"],
    allstars: ["All stars", "Three stars on every rung"],
    streak3: ["On a roll", "Studied three days in a row"],
    combo5: ["Combo five", "Five right answers in a row"]
  };
  var S = load();
  var game = document.getElementById("game");
  var hud, rungs, toast;

  function load() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; }
    s = s || {};
    s.done = s.done || {};          // module id -> {stars, best}
    s.failed = s.failed || {};      // module id -> true after a failed climb
    s.xp = s.xp || 0;
    s.badges = s.badges || [];
    s.streak = s.streak || {days: 0, last: ""};
    s.bestCombo = s.bestCombo || 0;
    return s;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  function day(offset) {
    var d = new Date(); d.setDate(d.getDate() + (offset || 0));
    return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  }
  function doneCount() { var n = 0; for (var k in S.done) if (S.done.hasOwnProperty(k)) n++; return n; }
  function nextIndex() {
    for (var i = 0; i < G.modules.length; i++) if (!S.done[G.modules[i].id]) return i;
    return G.modules.length;
  }
  function el(tag, cls, text) {
    var x = document.createElement(tag);
    if (cls) x.className = cls;
    if (text !== undefined) x.textContent = text;
    return x;
  }
  function stars(n) { return "★★★".slice(0, n) + "☆☆☆".slice(0, 3 - n); }
  function award(id) {
    if (S.badges.indexOf(id) >= 0) return;
    S.badges.push(id);
    say("Badge: " + BADGES[id][0], BADGES[id][1]);
  }
  function say(title, text) {
    toast.innerHTML = "";
    toast.appendChild(el("b", "", title));
    if (text) toast.appendChild(el("span", "", text));
    toast.className = "toast show";
    clearTimeout(say.t);
    say.t = setTimeout(function () { toast.className = "toast"; }, 3200);
  }
  function confetti() {
    var box = el("div", "confetti");
    for (var i = 0; i < 28; i++) {
      var p = el("i");
      p.style.left = (Math.random() * 100) + "%";
      p.style.animationDelay = (Math.random() * 0.4) + "s";
      p.style.transform = "rotate(" + Math.floor(Math.random() * 360) + "deg)";
      box.appendChild(p);
    }
    game.appendChild(box);
    setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 2200);
  }

  function paintHud() {
    var n = doneCount(), total = G.modules.length;
    hud.innerHTML = "";
    var rank = el("div", "rank");
    rank.appendChild(el("span", "rank-k", "Rank " + (n + 1) + " of " + (total + 1)));
    rank.appendChild(el("b", "rank-t", G.ranks[Math.min(n, G.ranks.length - 1)] || ""));
    rank.appendChild(el("small", "", n < total ? "Next: " + (G.ranks[n + 1] || "") : "Top of the ladder"));
    hud.appendChild(rank);
    var bar = el("div", "bar"), fill = el("i");
    fill.style.width = Math.round(100 * n / total) + "%";
    bar.appendChild(fill);
    hud.appendChild(bar);
    var stats = el("div", "stats");
    [["Points", S.xp], ["Rungs", n + "/" + total], ["Streak", (S.streak.days || 0) + " day" + (S.streak.days === 1 ? "" : "s")],
     ["Best combo", S.bestCombo]].forEach(function (p) {
      var s = el("div", "stat"); s.appendChild(el("b", "", String(p[1]))); s.appendChild(el("span", "", p[0])); stats.appendChild(s);
    });
    hud.appendChild(stats);
    var badges = el("div", "badges");
    Object.keys(BADGES).forEach(function (id) {
      var got = S.badges.indexOf(id) >= 0, b = el("span", "badge" + (got ? " got" : ""), BADGES[id][0]);
      b.title = BADGES[id][1];
      badges.appendChild(b);
    });
    hud.appendChild(badges);
    var reset = el("button", "ghost reset", "Start over");
    reset.type = "button";
    reset.addEventListener("click", function () {
      if (confirm("Reset all progress on this ladder?")) { localStorage.removeItem(KEY); S = load(); paintAll(); }
    });
    hud.appendChild(reset);
  }

  function paintRungs() {
    rungs.innerHTML = "";
    var next = nextIndex();
    for (var i = G.modules.length - 1; i >= 0; i--) {
      var m = G.modules[i], d = S.done[m.id];
      var state = d ? "done" : (i === next ? "current" : "locked");
      var r = el("a", "rung " + state);
      r.href = "#m-" + m.id;
      r.appendChild(el("span", "rn", String(i + 1)));
      r.appendChild(el("span", "rt", m.title));
      r.appendChild(el("span", "rs", d ? stars(d.stars) : (state === "current" ? "Climb next" : "Locked")));
      if (state === "locked") {
        r.addEventListener("click", function (ev) { ev.preventDefault(); say("Locked", "Climb the rung below first."); });
      } else {
        (function (id) {
          r.addEventListener("click", function () {
            var sec = document.getElementById("m-" + id), det = sec && sec.querySelector("details");
            if (det) det.open = true;
          });
        })(m.id);
      }
      rungs.appendChild(r);
    }
  }

  function paintModules() {
    var next = nextIndex();
    G.modules.forEach(function (m, i) {
      var sec = document.getElementById("m-" + m.id);
      if (!sec) return;
      var locked = !S.done[m.id] && i !== next;
      sec.classList.toggle("locked", locked);
      sec.classList.toggle("done", !!S.done[m.id]);
      var det = sec.querySelector("details");
      if (det && locked) det.open = false;
      var slot = sec.querySelector(".climb");
      if (slot) paintClimbStart(slot, m, i);
    });
  }

  function paintClimbStart(slot, m, i) {
    slot.innerHTML = "";
    var d = S.done[m.id];
    slot.appendChild(el("h4", "", d ? "Rung " + (i + 1) + " climbed " + stars(d.stars) : "Climb to rung " + (i + 2 <= G.modules.length ? i + 2 : "the top")));
    slot.appendChild(el("p", "", m.quiz.length + " questions. Get at least " + passMark(m) + " right to climb." +
                         (d && d.stars < 3 ? " Try again for three stars." : "")));
    var go = el("button", "primary", d ? "Climb again" : "Start the climb");
    go.type = "button";
    go.addEventListener("click", function () { runQuiz(slot, m, i); });
    slot.appendChild(go);
  }
  function passMark(m) { return Math.max(1, Math.ceil(m.quiz.length * 2 / 3)); }

  function runQuiz(slot, m, i) {
    var q = 0, right = 0, combo = 0, points = 0;
    function show() {
      slot.innerHTML = "";
      var item = m.quiz[q];
      slot.appendChild(el("div", "qhead", "Question " + (q + 1) + " of " + m.quiz.length + (combo >= 2 ? " · combo " + combo : "")));
      slot.appendChild(el("p", "qtext", item.q));
      var opts = el("div", "opts");
      item.options.forEach(function (text, k) {
        var b = el("button", "opt", text);
        b.type = "button";
        b.addEventListener("click", function () { answer(k, opts); });
        opts.appendChild(b);
      });
      slot.appendChild(opts);
    }
    function answer(k, opts) {
      var item = m.quiz[q], buttons = opts.querySelectorAll("button");
      for (var j = 0; j < buttons.length; j++) {
        buttons[j].disabled = true;
        if (j === item.answer) buttons[j].className = "opt right";
        else if (j === k) buttons[j].className = "opt wrong";
      }
      var ok = k === item.answer, gain = 0;
      if (ok) {
        right++; combo++;
        gain = Math.round(10 * (combo >= 5 ? 2 : combo >= 3 ? 1.5 : 1));
        points += gain;
        if (combo > S.bestCombo) S.bestCombo = combo;
        if (combo >= 5) award("combo5");
      } else {
        combo = 0;
      }
      var why = el("p", "why " + (ok ? "ok" : "no"), (ok ? "Right! +" + gain + ". " : "Not quite. ") + item.why);
      slot.appendChild(why);
      var nxt = el("button", "primary", q + 1 < m.quiz.length ? "Next question" : "See the result");
      nxt.type = "button";
      nxt.addEventListener("click", function () { q++; if (q < m.quiz.length) show(); else finish(); });
      slot.appendChild(nxt);
    }
    function finish() {
      var pass = right >= passMark(m), perfect = right === m.quiz.length, first = !S.done[m.id];
      var gained = points;
      slot.innerHTML = "";
      if (pass) {
        var st = perfect ? 3 : (right >= m.quiz.length - 1 ? 2 : 1);
        if (first) gained += 50;
        if (perfect) { gained += 25; award("perfect"); }
        if (S.streak.last !== day(0)) {
          S.streak.days = S.streak.last === day(-1) ? (S.streak.days || 0) + 1 : 1;
          S.streak.last = day(0);
          gained += 5 * S.streak.days;
          if (S.streak.days >= 3) award("streak3");
        }
        var prev = S.done[m.id];
        S.done[m.id] = {stars: Math.max(st, prev ? prev.stars : 0)};
        if (S.failed[m.id] && first) award("comeback");
        S.xp += gained;
        var n = doneCount();
        if (n === 1) award("first");
        if (n * 2 >= G.modules.length) award("halfway");
        if (n === G.modules.length) award("summit");
        var all3 = G.modules.every(function (x) { return S.done[x.id] && S.done[x.id].stars === 3; });
        if (all3) award("allstars");
        save();
        slot.appendChild(el("h4", "", (first ? "You climbed rung " + (i + 1) + "! " : "Climbed again ") + stars(S.done[m.id].stars)));
        slot.appendChild(el("p", "", right + " of " + m.quiz.length + " right · +" + gained + " points" +
                            (first ? " · New rank: " + (G.ranks[Math.min(n, G.ranks.length - 1)] || "") : "")));
        if (first) { confetti(); say("Rank up", G.ranks[Math.min(n, G.ranks.length - 1)]); }
        paintHud(); paintRungs();
        var nextMod = G.modules[i + 1];
        if (nextMod) {
          var go = el("a", "primary btnlink", "On to rung " + (i + 2) + ": " + nextMod.title);
          go.href = "#m-" + nextMod.id;
          go.addEventListener("click", function () { paintModules(); var d = document.querySelector("#m-" + nextMod.id + " details"); if (d) d.open = true; });
          slot.appendChild(go);
        } else {
          slot.appendChild(el("p", "", "That's the top of the ladder. Climb any rung again to earn three stars."));
        }
      } else {
        S.failed[m.id] = true;
        S.xp += gained;
        save();
        paintHud();
        slot.appendChild(el("h4", "", "Not this time: " + right + " of " + m.quiz.length));
        slot.appendChild(el("p", "", "You kept the +" + gained + " points. Reread the lessons above and try again; you need " +
                            passMark(m) + "."));
        var again = el("button", "primary", "Try the climb again");
        again.type = "button";
        again.addEventListener("click", function () { runQuiz(slot, m, i); });
        slot.appendChild(again);
      }
    }
    show();
  }

  function guardLocked() {
    G.modules.forEach(function (m, i) {
      var sec = document.getElementById("m-" + m.id), det = sec && sec.querySelector("details");
      if (!det) return;
      det.addEventListener("toggle", function () {
        if (det.open && sec.classList.contains("locked")) {
          det.open = false;
          say("Locked", "Climb rung " + (nextIndex() + 1) + " first: it opens the next one.");
        }
      });
    });
  }

  function paintAll() { paintHud(); paintRungs(); paintModules(); }

  hud = el("div", "hud");
  rungs = el("div", "rungs");
  toast = el("div", "toast");
  game.appendChild(hud);
  game.appendChild(rungs);
  document.body.appendChild(toast);
  guardLocked();
  paintAll();
})();
