/* Pure comparison logic for official Instagram data exports. Works in browsers and Node. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.InstaLogic = factory();
})(typeof self !== "undefined" ? self : this, function () {
  function cleanUsername(value) {
    return String(value == null ? "" : value)
      .trim()
      .replace(/^@+/, "")
      .trim();
  }

  function entryUsername(item) {
    if (typeof item === "string") return cleanUsername(item);
    if (!item || typeof item !== "object") return "";
    if (item.string_list_data && item.string_list_data.length) {
      var first = item.string_list_data[0];
      if (first && first.value) return cleanUsername(first.value);
      if (first && first.href) {
        var match = String(first.href).match(/instagram\.com\/([^/?#]+)/i);
        if (match) return cleanUsername(decodeURIComponent(match[1]));
      }
    }
    if (item.title) return cleanUsername(item.title);
    if (item.username) return cleanUsername(item.username);
    if (item.value) return cleanUsername(item.value);
    return "";
  }

  // Accepts followers_1.json (array), following.json ({relationships_following: []}),
  // and equivalent export shapes. Returns unique usernames preserving order.
  function extractUsers(data) {
    var list;
    if (Array.isArray(data)) list = data;
    else if (data && Array.isArray(data.relationships_following)) list = data.relationships_following;
    else if (data && Array.isArray(data.relationships_followers)) list = data.relationships_followers;
    else if (data && Array.isArray(data.followers)) list = data.followers;
    else throw new Error("Unrecognized export format: expected a JSON array or a relationships_following/relationships_followers list.");

    var seen = Object.create(null);
    var out = [];
    list.forEach(function (item) {
      var name = entryUsername(item);
      var key = name.toLowerCase();
      if (!name || seen[key]) return;
      seen[key] = true;
      out.push(name);
    });
    return out;
  }

  function toMap(users) {
    var map = Object.create(null);
    users.forEach(function (user) {
      var clean = cleanUsername(user);
      var key = clean.toLowerCase();
      if (clean && !map[key]) map[key] = clean;
    });
    return map;
  }

  // A username is compared case-insensitively, as Instagram usernames are case-insensitive.
  function compare(followers, following) {
    var followerMap = toMap(followers);
    var followingMap = toMap(following);
    var notFollowingBack = [];
    var notFollowedByYou = [];
    var mutual = [];

    Object.keys(followingMap).sort().forEach(function (key) {
      if (followerMap[key]) mutual.push(followingMap[key]);
      else notFollowingBack.push(followingMap[key]);
    });
    Object.keys(followerMap).sort().forEach(function (key) {
      if (!followingMap[key]) notFollowedByYou.push(followerMap[key]);
    });
    mutual.sort(function (a, b) { return a.toLowerCase().localeCompare(b.toLowerCase()); });
    notFollowingBack.sort(function (a, b) { return a.toLowerCase().localeCompare(b.toLowerCase()); });
    notFollowedByYou.sort(function (a, b) { return a.toLowerCase().localeCompare(b.toLowerCase()); });

    return {
      followersCount: Object.keys(followerMap).length,
      followingCount: Object.keys(followingMap).length,
      notFollowingBack: notFollowingBack,
      notFollowedByYou: notFollowedByYou,
      mutual: mutual,
    };
  }

  function csvCell(value) {
    var text = String(value == null ? "" : value);
    // Neutralize spreadsheet formula injection, then quote/escape for CSV.
    if (/^[=+\-@\t\r]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  }

  function toCsv(usernames, label) {
    var header = label ? csvCell("Category") + "," + csvCell("Username") : csvCell("Username");
    var rows = (usernames || []).map(function (name) {
      return label ? csvCell(label) + "," + csvCell(name) : csvCell(name);
    });
    return [header].concat(rows).join("\r\n") + "\r\n";
  }

  return {
    cleanUsername: cleanUsername,
    extractUsers: extractUsers,
    compare: compare,
    csvCell: csvCell,
    toCsv: toCsv,
  };
});
