import { aboutOf } from "@/content/about";
import { db } from "@/server/db";
import { getUser } from "@/server/user";

/** A copy of the learner's own data, as a file. Secrets such as tokens and license keys are left out. */
export async function GET() {
  const user = await getUser();
  if (!user) return new Response(null, { status: 401 });
  const own = { where: { userId: user.id } };
  const [lessons, practice, points, days, badges, certificates, orders, likes] = await Promise.all([
    db().lessonProgress.findMany({ ...own, select: { lessonKey: true, completedAt: true } }),
    db().practiceProgress.findMany({ ...own, omit: { userId: true } }),
    db().pointEntry.findMany({ ...own, omit: { userId: true } }),
    db().activityDay.findMany({ ...own, omit: { userId: true } }),
    db().userBadge.findMany({ ...own, omit: { userId: true } }),
    db().certificate.findMany({ ...own, omit: { userId: true, data: true } }),
    db().order.findMany({ ...own, omit: { userId: true, decidedById: true } }),
    db().talkLike.findMany({ ...own, omit: { userId: true } }),
  ]);
  const { name, email, origin, pricingAt, createdAt, premiumAt, premiumUntil, startCourse, showOnLeaderboard, festive, avatar } = user;
  const body = { profile: { name, email, origin, pricingAt, createdAt, premiumAt, premiumUntil, startCourse, showOnLeaderboard, festive, avatar }, about: aboutOf(user.about), lessons, practice, points, days, badges, certificates, orders, likes };
  return new Response(JSON.stringify(body, null, 2), { headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": 'attachment; filename="excelhack-data.json"', "Cache-Control": "no-store" } });
}
