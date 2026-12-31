import { z } from "zod";
import Pass from "../models/Pass.js";
import { BLOCKS } from "../config/rules.js";
import { daysAgo, indiaHour } from "../services/time.js";

const querySchema = z.object({ days: z.coerce.number().int().min(1).max(365).default(30) });

export const getReport = async (req, res) => {
  const { days } = querySchema.parse(req.query);
  const passes = await Pass.find({ createdAt: { $gte: daysAgo(days) } })
    .sort({ createdAt: -1 })
    .populate("student", "name rollNo block")
    .lean();

  const exits = passes.filter(({ exitAt }) => exitAt);
  const returned = passes.filter(({ entryAt }) => entryAt);
  const late = returned.filter(({ lateMinutes }) => lateMinutes > 0);
  const reviewed = passes.filter(({ reviewedAt }) => reviewedAt);
  const reviewTime = reviewed.reduce((sum, pass) => sum + (pass.reviewedAt - pass.createdAt), 0);

  res.json({
    summary: {
      requests: passes.length,
      exits: exits.length,
      late: late.length,
      onTimeRate: returned.length ? Math.round(((returned.length - late.length) / returned.length) * 100) : null,
      reviewMinutes: reviewed.length ? Math.round(reviewTime / reviewed.length / 60000) : null,
    },
    exitsByHour: Array.from({ length: 24 }, (_, hour) => ({
      hour,
      count: exits.filter(({ exitAt }) => indiaHour(exitAt) === hour).length,
    })),
    lateByBlock: BLOCKS.map((block) => ({
      block,
      count: late.filter(({ student }) => student?.block === block).length,
    })),
    passes,
  });
};
