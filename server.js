const express = require("express");
const play = require("play-dl");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.json({
        online: true,
        service: "TATrMusic backend"
    });
});

app.post("/convert", async (req, res) => {
    try {
        const { youtubeUrl } = req.body || {};

        console.log("[TATrMusic] Convert request:", youtubeUrl);

        if (!youtubeUrl) {
            return res.status(400).json({
                success: false,
                error: "youtubeUrl is required"
            });
        }

        const validation = play.yt_validate(youtubeUrl);

        console.log("[TATrMusic] Validation:", validation);

        if (validation !== "video") {
            return res.status(400).json({
                success: false,
                error: "Invalid YouTube video URL"
            });
        }

        console.log("[TATrMusic] Getting video info...");

        const videoInfo = await play.video_info(youtubeUrl);

        if (!videoInfo || !videoInfo.video_details) {
            throw new Error("No video information returned");
        }

        const details = videoInfo.video_details;

        console.log("[TATrMusic] Title:", details.title);
        console.log("[TATrMusic] Duration:", details.durationInSec);

        console.log("[TATrMusic] Getting audio stream...");

        const stream = await play.stream_from_info(videoInfo, {
            quality: 2,
            discordPlayerCompatibility: false
        });

        if (!stream || !stream.url) {
            throw new Error("No stream URL returned by play-dl");
        }

        console.log("[TATrMusic] Stream URL received.");

        return res.status(200).json({
            success: true,
            title: details.title || "YouTube Audio",
            duration: details.durationInSec || 0,
            audioUrl: stream.url
        });

    } catch (err) {
        console.error("[TATrMusic] Extraction error:");
        console.error(err);

        return res.status(500).json({
            success: false,
            error: "Extraction failed",
            details: err.message || String(err)
        });
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
    console.log(`TATrMusic backend listening on port ${PORT}`);
});
