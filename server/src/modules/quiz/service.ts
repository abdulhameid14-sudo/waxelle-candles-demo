import type { ProductCategory } from "@prisma/client";
import { prisma } from "../../shared/prisma.js";
import { toProductSummary } from "../products/service.js";

export interface QuizAnswers {
  scent: "warm" | "fresh" | "sweet" | "earthy";
  occasion: "self" | "gift" | "home";
  budget?: "under_300" | "300_600" | "600_plus";
}

const SCENT_CATEGORIES: Record<QuizAnswers["scent"], ProductCategory[]> = {
  warm: ["coconut", "novelty"],
  fresh: ["galaxy", "bouquets"],
  sweet: ["lotion", "gifts"],
  earthy: ["novelty", "coconut"],
};

const OCCASION_CATEGORIES: Record<QuizAnswers["occasion"], ProductCategory[]> = {
  gift: ["bouquets", "gifts"],
  self: ["lotion", "novelty"],
  home: ["coconut", "galaxy"],
};

export async function submitQuiz(answers: QuizAnswers, email?: string) {
  const categories = [...new Set([...SCENT_CATEGORIES[answers.scent], ...OCCASION_CATEGORIES[answers.occasion]])];

  const matches = await prisma.product.findMany({
    where: { isLive: true, deletedAt: null, category: { in: categories } },
    orderBy: [{ ratingAverage: "desc" }, { sortWeight: "asc" }],
    include: { images: { orderBy: { position: "asc" } }, variants: true },
    take: 6,
  });

  let picks = matches.slice(0, 3);
  if (picks.length < 3) {
    const backfill = await prisma.product.findMany({
      where: { isLive: true, deletedAt: null, id: { notIn: picks.map((p) => p.id) } },
      orderBy: [{ sortWeight: "asc" }],
      include: { images: { orderBy: { position: "asc" } }, variants: true },
      take: 3 - picks.length,
    });
    picks = [...picks, ...backfill];
  }

  await prisma.quizResponse.create({
    data: { answers: answers as object, recommendedProductIds: picks.map((p) => p.id), email },
  });

  return picks.map(toProductSummary);
}
