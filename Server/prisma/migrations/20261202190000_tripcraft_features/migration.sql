ALTER TABLE "Trip" ADD COLUMN "destinationId" INTEGER, ADD COLUMN "travelers" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "TripActivity" ADD COLUMN "position" INTEGER NOT NULL DEFAULT 0, ADD COLUMN "indoor" BOOLEAN;
CREATE INDEX "Trip_userId_startDate_idx" ON "Trip"("userId", "startDate");
CREATE INDEX "TripActivity_tripId_startTime_idx" ON "TripActivity"("tripId", "startTime");
CREATE INDEX "Expense_tripId_date_idx" ON "Expense"("tripId", "date");
CREATE INDEX "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt");
