import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";

function resolveUrl(base: string, relative: string): string {
  try {
    return new URL(relative, base).href;
  } catch (e) {
    return relative;
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware for parsing JSON
  app.use(express.json());

  // API Route: Live Stream Proxy
  app.get("/api/proxy", async (req, res) => {
    const targetUrl = req.query.url as string;
    if (!targetUrl) {
      return res.status(400).send("Missing 'url' parameter");
    }

    try {
      // Fetch stream from target URL with typical player headers
      const response = await fetch(targetUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          "Referer": new URL(targetUrl).origin,
          "Accept": "*/*"
        }
      });

      if (!response.ok) {
        return res.status(response.status).send(`Failed to stream source content: ${response.statusText}`);
      }

      const contentType = response.headers.get("content-type") || "";
      
      // Setup CORS and response headers
      res.setHeader("Access-Control-Allow-Origin", "*");
      res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "*");
      
      // Case 1: M3U8 Playlist
      if (
        targetUrl.includes(".m3u8") || 
        contentType.includes("mpegurl") || 
        contentType.includes("application/x-mpegURL") ||
        contentType.includes("application/vnd.apple.mpegurl")
      ) {
        const text = await response.text();
        const lines = text.split("\n");
        const rewrittenLines = lines.map(line => {
          const trimmed = line.trim();
          if (!trimmed) return line;
          if (trimmed.startsWith("#")) {
            // Rewrite URI elements in tags (e.g. URI="sub-playlist.m3u8")
            return trimmed.replace(/(URI=["'])([^"']*)(["'])/g, (match, prefix, uri, suffix) => {
              if (uri.startsWith("data:") || uri.startsWith("javascript:")) {
                return match;
              }
              const resolved = resolveUrl(targetUrl, uri);
              return `${prefix}/api/proxy?url=${encodeURIComponent(resolved)}${suffix}`;
            });
          }
          // Rewrite segment stream links
          const resolved = resolveUrl(targetUrl, trimmed);
          return `/api/proxy?url=${encodeURIComponent(resolved)}`;
        });
        
        res.setHeader("Content-Type", "application/vnd.apple.mpegurl");
        return res.send(rewrittenLines.join("\n"));
      }

      // Case 2: TS Segments, FLV streams or other media files
      res.setHeader("Content-Type", contentType || "video/mp2t");
      
      // Highly optimize segment caching for low latency and zero buffer lag (Sportzfy style)
      if (targetUrl.includes(".ts") || contentType.includes("video/mp2t")) {
        res.setHeader("Cache-Control", "public, max-age=86400, immutable");
      } else {
        res.setHeader("Cache-Control", "no-cache");
      }

      // Stream the binary chunk by chunk
      if (response.body) {
        const reader = response.body.getReader();
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          res.write(Buffer.from(value));
        }
        res.end();
      } else {
        res.status(500).send("No binary stream body found");
      }
    } catch (error: any) {
      console.error("Stream Proxy Error:", error);
      if (!res.headersSent) {
        res.status(500).send(`Stream Proxy Error: ${error.message}`);
      }
    }
  });

  // Serve static files / Vite middleware
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`FIFA World Cup TV server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
