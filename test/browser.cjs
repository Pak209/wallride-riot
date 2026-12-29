// Finds a browser: CHROMIUM, common install paths, then Playwright's own.
const fs = require("fs");
module.exports = (chromium) => {
  const found = [
    process.env.CHROMIUM,
    "/usr/bin/chromium",
    "/usr/bin/google-chrome",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].find((p) => p && fs.existsSync(p));
  return chromium.launch({
    executablePath: found,
    args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
  });
};
