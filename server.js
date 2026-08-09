const express = require("express");
const cors = require("cors");
const { spawn } = require("child_process");

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

const PORT = process.env.PORT || 3000;

/*
    Run yt-dlp through Python.

    Render build command:
        npm install && pip3 install -U yt-dlp

    This avoids the old play-dl dependency completely.
*/

function runYtDlp(url) {
    return new Promise((resolve, reject) => {
        const args = [
            "-m",
            "yt_dlp",

            "--dump-single-json",
            "--no-warnings",
            "--no-playlist",
            "--skip-download",

            // Prefer an audio format with a direct URL.
            "-f",
            "bestaudio/best",

            // Helps with current YouTube client behavior.
            "--extractor-args",
            "youtube:player_client=default,web_embedded",

            url
        ];

        console.log("[TATrMusic] Starting yt-dlp...");

        const process = spawn("python3", args);

        let stdout = "";
        let stderr = "";

        process.stdout.on("data", (data) => {
            stdout += data.toString();
        });

        process.stderr.on("data", (data) => {
            stderr += data.toString();
        });

        process.on("error", (error) => {
            reject(error);
        });

        process.on("close", (code) => {
            console.log("[TATrMusic] yt-dlp exit code:", code);

            if (code !== 0) {
                console.error("[TATrMusic] yt-dlp stderr:");
                console.error(stderr);

                reject(
                    new Error(
                        stderr.trim() ||
                        `yt-dlp exited with code ${code}`
                    )
                );

                return;
            }

            try {
                const info = JSON.parse(stdout);

                resolve(info);
            } catch (error) {
                console.error("[TATrMusic] Invalid yt-dlp JSON:");
                console.error(stdout);

                reject(
                    new Error(
                        "yt-dlp returned invalid JSON"
                    )
                );
            }
        });
    });
}


/*
    Health check
*/

app.get("/", (req, res) => {
    res.json({
        online: true,
        service: "TATrMusic backend",
        extractor: "yt-dlp"
    });
});


/*
    YouTube conversion/extraction endpoint

    This keeps the exact API your existing
    Roblox Luau code already expects:

        POST /convert

        {
            "youtubeUrl": "..."
        }

    Response:

        {
            "success": true,
            "title": "...",
            "duration": 123,
            "audioUrl": "https://..."
        }
*/

app.post("/convert", async (req, res) => {
    const youtubeUrl = req.body?.youtubeUrl;

    console.log("----------------------------------------");
    console.log("[TATrMusic] /convert request");
    console.log("[TATrMusic] URL:", youtubeUrl);

    if (!youtubeUrl || typeof youtubeUrl !== "string") {
        return res.status(400).json({
            success: false,
            error: "Missing youtubeUrl"
        });
    }

    const trimmedUrl = youtubeUrl.trim();

    if (
        !trimmedUrl.includes("youtube.com/") &&
        !trimmedUrl.includes("youtu.be/")
    ) {
        return res.status(400).json({
            success: false,
            error: "Please provide a YouTube video URL"
        });
    }

    try {
        const info = await runYtDlp(trimmedUrl);

        if (!info) {
            throw new Error("No information returned");
        }

        /*
            yt-dlp may return the selected format's URL
            directly in info.url.
        */

        let audioUrl = info.url;

        /*
            Fallback: inspect formats if info.url wasn't
            populated.
        */

        if (!audioUrl && Array.isArray(info.formats)) {
            const audioFormats = info.formats
                .filter((format) => {
                    return (
                        format &&
                        format.url &&
                        format.vcodec === "none" &&
                        format.acodec &&
                        format.acodec !== "none"
                    );
                })
                .sort((a, b) => {
                    return (
                        (b.abr || 0) -
                        (a.abr || 0)
                    );
                });

            if (audioFormats.length > 0) {
                audioUrl = audioFormats[0].url;
            }
        }

        if (!audioUrl) {
            throw new Error(
                "YouTube did not provide a usable audio stream URL"
            );
        }

        console.log(
            "[TATrMusic] Extracted:",
            info.title
        );

        console.log(
            "[TATrMusic] Audio URL obtained"
        );

        return res.status(200).json({
            success: true,
            title: info.title || "YouTube Audio",
            duration: Number(info.duration) || 0,
            audioUrl: audioUrl
        });

    } catch (error) {
        console.error(
            "[TATrMusic] EXTRACTION ERROR:"
        );

        console.error(
            error?.message || error
        );

        return res.status(500).json({
            success: false,
            error:
                error?.message ||
                "YouTube extraction failed"
        });
    }
});


/*
    Start server
*/

app.listen(PORT, "0.0.0.0", () => {
    console.log(
        `[TATrMusic] Server listening on port ${PORT}`
    );
});
