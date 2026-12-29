const fs = require("fs");
const code = require("esbuild").buildSync({
  entryPoints: ["ship.js"],
  bundle: true,
  minify: true,
  write: false,
}).outputFiles[0].text;
fs.writeFileSync(
  "index.html",
  fs
    .readFileSync("index.template.html", "utf8")
    .replace(
      "/*bundle*/",
      () =>
        fs.readFileSync("peer.js", "utf8") +
        "\n" +
        code.replaceAll("</script", "<\\/script"),
    ),
);
