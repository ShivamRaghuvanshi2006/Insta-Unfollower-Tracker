(function () {
  var followers = null;
  var following = null;
  var result = null;
  var currentView = "notFollowingBack";
  var $ = function (id) { return document.getElementById(id); };
  var labels = {
    notFollowingBack: "Don't follow you back",
    notFollowedByYou: "You don't follow back",
    mutual: "Mutual",
  };

  function setStatus(text, kind) {
    var el = $("status");
    el.textContent = text;
    el.className = "status" + (kind ? " " + kind : "");
  }

  async function readJsonFiles(fileList) {
    var users = [];
    for (var i = 0; i < fileList.length; i++) {
      var file = fileList[i];
      var text = await file.text();
      var data;
      try { data = JSON.parse(text); }
      catch (e) { throw new Error("Could not parse " + file.name + " as JSON."); }
      users = users.concat(window.InstaLogic.extractUsers(data));
    }
    return users;
  }

  async function update() {
    if (!followers || !following) return;
    // Fall back to an empty list if the user has zero followers/following only when files were loaded.
    result = window.InstaLogic.compare(followers, following);
    $("stat-followers").textContent = String(result.followersCount);
    $("stat-following").textContent = String(result.followingCount);
    $("stat-not-back").textContent = String(result.notFollowingBack.length);
    $("stat-not-followed").textContent = String(result.notFollowedByYou.length);
    $("results").classList.remove("hidden");
    $("search").value = "";
    renderList();
  }

  function visibleUsers() {
    if (!result) return [];
    var list = result[currentView] || [];
    var query = $("search").value.trim().toLowerCase();
    if (!query) return list;
    return list.filter(function (name) { return name.toLowerCase().indexOf(query) !== -1; });
  }

  function renderList() {
    var list = visibleUsers();
    var all = result ? result[currentView].length : 0;
    var ul = $("user-list");
    ul.textContent = "";
    list.forEach(function (name) {
      var li = document.createElement("li");
      li.textContent = name; // textContent keeps hostile usernames inert
      ul.appendChild(li);
    });
    $("empty-list").classList.toggle("hidden", list.length > 0);
    $("list-summary").textContent = result
      ? "Showing " + list.length + " of " + all + " in " + labels[currentView] + "."
      : "";
  }

  function downloadCsv() {
    var list = visibleUsers();
    var csv = window.InstaLogic.toCsv(list, labels[currentView]);
    var blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var link = document.createElement("a");
    link.href = url;
    link.download = "instagram-" + currentView.replace(/[A-Z]/g, function (c) { return "-" + c.toLowerCase(); }) + ".csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  $("followers-file").addEventListener("change", async function (e) {
    if (!e.target.files.length) return;
    try {
      followers = await readJsonFiles(e.target.files);
      setStatus("Loaded " + followers.length + " follower usernames from " + e.target.files.length + " file(s)." + (following ? " Ready." : " Now choose following.json."), "ok");
      await update();
    } catch (err) {
      followers = null;
      setStatus(err.message + " Choose an official Instagram JSON export.", "error");
    }
  });

  $("following-file").addEventListener("change", async function (e) {
    if (!e.target.files.length) return;
    try {
      following = await readJsonFiles(e.target.files);
      setStatus("Loaded " + following.length + " following usernames." + (followers ? " Ready." : " Now choose followers_1.json."), "ok");
      await update();
    } catch (err) {
      following = null;
      setStatus(err.message + " Choose an official Instagram JSON export.", "error");
    }
  });

  document.querySelectorAll(".tab").forEach(function (tab) {
    tab.addEventListener("click", function () {
      currentView = tab.getAttribute("data-view");
      document.querySelectorAll(".tab").forEach(function (t) {
        var active = t === tab;
        t.classList.toggle("active", active);
        t.setAttribute("aria-selected", active ? "true" : "false");
      });
      renderList();
    });
  });

  $("search").addEventListener("input", renderList);
  $("download-csv").addEventListener("click", downloadCsv);
  $("copy-list").addEventListener("click", async function () {
    var text = visibleUsers().join("\n");
    var button = $("copy-list");
    try {
      await navigator.clipboard.writeText(text);
      button.textContent = "Copied";
    } catch (e) {
      button.textContent = "Copy failed";
    }
    setTimeout(function () { button.textContent = "Copy list"; }, 1400);
  });
})();
