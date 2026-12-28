-- How often a video was started, and who liked it.
ALTER TABLE "Talk" ADD COLUMN "views" INTEGER NOT NULL DEFAULT 0;

CREATE TABLE "TalkLike" (
    "slug" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "TalkLike_pkey" PRIMARY KEY ("slug", "userId")
);
CREATE INDEX "TalkLike_userId_idx" ON "TalkLike"("userId");
ALTER TABLE "TalkLike" ADD CONSTRAINT "TalkLike_slug_fkey" FOREIGN KEY ("slug") REFERENCES "Talk"("slug") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TalkLike" ADD CONSTRAINT "TalkLike_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
