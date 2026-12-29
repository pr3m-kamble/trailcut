# Running Trailcut on macOS

From this directory run `npm run dev` with npm and Python 3 installed. No npm install is required. Alternatively, use Python 3 directly.

    python3 -m http.server 5173 --bind 127.0.0.1 --directory dist

Visit http://127.0.0.1:5173/ and press Control+C in Terminal to stop.

## GitHub

Create an empty GitHub repository called trailcut. Replace YOUR_USERNAME below.

    git init
    git add .
    git commit -m "Initial Trailcut release"
    git branch -M main
    git remote add origin https://github.com/YOUR_USERNAME/trailcut.git
    git push -u origin main

Keep personal Timeline files out of this directory. Import the repository into Vercel with the project root at this directory. The included vercel.json selects dist as the static output directory. No build step is required.

See ADS.md for AdSense configuration. The live site is unaffected by this local package.
