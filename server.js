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
    const youtubeUrl = req.body?.youtubeUrl;

    console.log("=================================");
    console.log("[TATrMusic] /convert");
    console.log("[TATrMusic] URL:", youtubeUrl);

    if (!youtubeUrl) {
        return res.status(400).json({
            success: false,
            error: "Missing youtubeUrl"
        });
    }

    try {
        const validation = play.yt_validate(youtubeUrl);

        console.log("[TATrMusic] Validation:", validation);

        if (validation !== "video") {
            return res.status(400).json({
                success: false,
                error: "Invalid YouTube URL"
            });
        }

        console.log("[TATrMusic] Calling video_info...");

        const info = await play.video_info(youtubeUrl);

        console.log("[TATrMusic] video_info succeeded");

        const title =
            info?.video_details?.title ||
            "YouTube Audio";

        const duration =
            info?.video_details?.durationInSec ||
            0;

        console.log("[TATrMusic] Title:", title);
        console.log("[TATrMusic] Duration:", duration);

        console.log("[TATrMusic] Calling stream_from_info...");

        const stream = await play.stream_from_info(info, {
            quality: 2
        });

        console.log("[TATrMusic] stream_from_info succeeded");

        if (!stream || !stream.url) {
            throw new Error("play-dl returned no stream URL");
        }

        console.log("[TATrMusic] Audio URL obtained");

        return res.json({
            success: true,
            title: title,
            duration: duration,
            audioUrl: stream.url
        });

    } catch (err) {
        console.error("=================================");
        console.error("[TATrMusic] EXTRACTION FAILED");
        console.error(err);
        console.error(err?.stack);
        console.error("=================================");

        return res.status(500).json({
            success: false,
            error: err?.message || String(err)
        });
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
    console.log("TATrMusic backend running on port " + PORT);
});
