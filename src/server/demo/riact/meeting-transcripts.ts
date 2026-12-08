/**
 * Realistic seeded advisor–client transcripts for the RIACT demo corpus.
 * Speakers stay "Advisor" / "Client" to match the meeting UI; content is
 * conversational (not a one-line summary) and ~8–12 minutes.
 */

export type SeedTranscriptSegment = {
  startTime: number;
  endTime: number;
  speaker: string;
  text: string;
};

export type SeedDisclosure = {
  text: string;
  startTime: number;
  endTime: number;
  snippet: string;
  confidence: number;
};

export type SeedFollowUp = {
  text: string;
  startTime: number;
  endTime: number;
  snippet: string;
  confidence: number;
};

export type SeedMeetingDialogue = {
  transcript: {
    segments: SeedTranscriptSegment[];
    duration: number;
  };
  disclosure: SeedDisclosure;
  followUp: SeedFollowUp;
  recommendations: Array<{
    text: string;
    startTime: number;
    endTime: number;
    snippet: string;
    confidence: number;
  }>;
};

type Turn = { speaker: "Advisor" | "Client"; text: string; seconds: number };

function buildFromTurns(turns: Turn[]): {
  segments: SeedTranscriptSegment[];
  duration: number;
} {
  // Pace slightly slower than raw word-time so the call reads like a live review
  // with natural pauses (not a compressed summary).
  let t = 12;
  const segments: SeedTranscriptSegment[] = [];
  for (const turn of turns) {
    const spoken = Math.round(turn.seconds * 1.35);
    const startTime = t;
    const endTime = t + spoken;
    segments.push({
      startTime,
      endTime,
      speaker: turn.speaker,
      text: turn.text,
    });
    t = endTime + 3;
  }
  return { segments, duration: t + 8 };
}

function feeAndDistributionDialogue(clientName: string): Turn[] {
  const first = clientName.split(" ")[0] ?? clientName;
  return [
    {
      speaker: "Advisor",
      seconds: 22,
      text: `Hi ${first}, thanks for making time. I pulled up your Q2 fee statement and the distribution schedule we talked about last quarter — happy to walk through both before we lock anything in.`,
    },
    {
      speaker: "Client",
      seconds: 14,
      text: "Sounds good. The fee line looked a little higher than I expected on the statement, so I wanted to understand that first.",
    },
    {
      speaker: "Advisor",
      seconds: 36,
      text: "Absolutely. On the managed account the advisory fee is still one percent annually, billed quarterly in arrears. This statement covers April through June. The dollar amount is up a bit because the account value rose after the rebalance in May — the percentage rate itself did not change from what you acknowledged at onboarding.",
    },
    {
      speaker: "Client",
      seconds: 16,
      text: "Okay, that helps. So if the market is up, the fee dollars go up even when the percentage stays the same?",
    },
    {
      speaker: "Advisor",
      seconds: 28,
      text: "That's right. Same fee schedule. I can email the current fee schedule PDF again after this call so you have it next to the statement. And as always, no performance is guaranteed — past gains don't mean future returns.",
    },
    {
      speaker: "Client",
      seconds: 18,
      text: "Please do send that. On the distribution side, I'm still planning to start the monthly draw in October for the house remodel. Has anything changed on your end?",
    },
    {
      speaker: "Advisor",
      seconds: 24,
      text: "Nothing material on our side. Before we size the draw, remind me — is the remodel still looking like a twelve to eighteen month project, or did the contractor push it out?",
    },
    {
      speaker: "Client",
      seconds: 20,
      text: "Still about fifteen months, starting October. We already set aside some cash in the bank, so this draw is really the top-up.",
    },
    {
      speaker: "Advisor",
      seconds: 38,
      text: "Got it. Based on what we have on file — moderate risk tolerance, five-to-seven year remodel horizon, and the cash reserve already set aside — a four thousand dollar monthly distribution from the taxable brokerage looks workable without forcing sales in the IRA. I'd recommend we earmark that and keep the retirement accounts untouched for now.",
    },
    {
      speaker: "Client",
      seconds: 18,
      text: "Four thousand feels right. Do we need to change anything on withholding, or is that only if it comes from the IRA?",
    },
    {
      speaker: "Advisor",
      seconds: 32,
      text: "For the taxable brokerage there's no mandatory withholding the way there is on an IRA distribution. We'll still track cost basis and any gains on the shares we sell to fund the transfer. I'll note the October start date and put a calendar reminder for a mid-September check-in in case markets move a lot before then.",
    },
    {
      speaker: "Client",
      seconds: 14,
      text: "That works. Anything else I should be thinking about before we lock this in?",
    },
    {
      speaker: "Advisor",
      seconds: 34,
      text: "Two things. First, suitability — your investment policy still points to a balanced allocation, and this distribution doesn't change that profile. Second, if the remodel timeline slips, we can pause or reduce the draw; just tell me before the September reminder. I'll send a short written summary covering the fee explanation and the distribution plan.",
    },
    {
      speaker: "Client",
      seconds: 18,
      text: "Perfect. Please send the follow-up in writing, including the fee schedule and the October distribution amount of four thousand a month.",
    },
    {
      speaker: "Advisor",
      seconds: 20,
      text: "Will do — you'll have that by end of day. Thanks again, and reach out if anything changes on the remodel timeline or if the statement still looks off after you compare it to the fee schedule.",
    },
    {
      speaker: "Client",
      seconds: 10,
      text: "Will do. Thanks for walking me through it.",
    },
  ];
}

function suitabilityRolloverDialogue(clientName: string): Turn[] {
  const first = clientName.split(" ")[0] ?? clientName;
  return [
    {
      speaker: "Advisor",
      seconds: 16,
      text: `Hi ${first}. I wanted to compare keeping your old 401(k) where it is versus rolling it into the managed IRA, including the fee differences.`,
    },
    {
      speaker: "Client",
      seconds: 12,
      text: "Yes — the plan website shows about half a percent in fund expenses, but I'm not sure how that stacks up against your fee.",
    },
    {
      speaker: "Advisor",
      seconds: 34,
      text: "Fair question. Your current plan's all-in cost looks roughly sixty to seventy basis points once you include the admin fee. Our advisory fee is one percent on the managed IRA, and we would use lower-cost ETFs inside it. Rolling over is a recommendation, not a requirement — you can leave it in the plan if you prefer the lower sticker cost and the loan feature.",
    },
    {
      speaker: "Client",
      seconds: 14,
      text: "I don't need a loan. I mainly care about simplicity and whether the higher fee is worth it.",
    },
    {
      speaker: "Advisor",
      seconds: 28,
      text: "Understood. Given your timeline to retirement and preference for one consolidated statement, I think the rollover can still fit your suitability profile — but only if you're comfortable with the fee trade-off. I'll put a one-page comparison in writing: plan costs, advisory fee, and what you'd give up by leaving the plan.",
    },
    {
      speaker: "Client",
      seconds: 12,
      text: "Please send that comparison before I decide. I don't want to move money until I've read it.",
    },
    {
      speaker: "Advisor",
      seconds: 18,
      text: "Absolutely. No action until you've reviewed the written comparison. I'll email it today and we can schedule a short follow-up next week.",
    },
    {
      speaker: "Client",
      seconds: 8,
      text: "That sounds good. Thanks.",
    },
  ];
}

function annualReviewDialogue(clientName: string): Turn[] {
  const first = clientName.split(" ")[0] ?? clientName;
  return [
    {
      speaker: "Advisor",
      seconds: 14,
      text: `Good afternoon ${first}. For your annual review I'd like to cover performance context, the fee schedule, and whether your goals still match the portfolio.`,
    },
    {
      speaker: "Client",
      seconds: 10,
      text: "Sure. My main question is whether we're still on track for retiring around sixty-seven.",
    },
    {
      speaker: "Advisor",
      seconds: 30,
      text: "Based on the current savings rate and a moderate allocation, the plan still looks on track, with the usual caveat that markets can be volatile and past performance is not a guarantee of future results. Your risk questionnaire from last year still fits — unless something big changed at work or with family expenses.",
    },
    {
      speaker: "Client",
      seconds: 12,
      text: "Nothing major. Same job, kids are through college. Fees are still one percent, correct?",
    },
    {
      speaker: "Advisor",
      seconds: 20,
      text: "Yes — advisory fee remains one percent annually, billed quarterly. I'll attach the current fee schedule and Form CRS with the meeting summary so you have the latest versions on file.",
    },
    {
      speaker: "Client",
      seconds: 10,
      text: "Please do. And if anything looks off in the summary, I'll reply by email.",
    },
    {
      speaker: "Advisor",
      seconds: 14,
      text: "Perfect. I'll send the written summary this afternoon. Thanks for the review.",
    },
  ];
}

function onboardingDialogue(clientName: string): Turn[] {
  const first = clientName.split(" ")[0] ?? clientName;
  return [
    {
      speaker: "Advisor",
      seconds: 16,
      text: `Welcome ${first}. Today we'll finish the IPS questionnaire, confirm your risk profile, and walk through how our advisory fee works before any money moves.`,
    },
    {
      speaker: "Client",
      seconds: 10,
      text: "Sounds good. I already filled out most of the risk form online.",
    },
    {
      speaker: "Advisor",
      seconds: 28,
      text: "Great. Your answers point to a moderate profile — roughly sixty forty stocks to bonds. Our advisory fee is one percent of assets under management, billed quarterly in arrears. You'll also receive Form CRS and the Part 2A brochure; please read those and let me know if anything is unclear.",
    },
    {
      speaker: "Client",
      seconds: 12,
      text: "I skimmed the brochure. Can you email both documents again so I have them with the IPS?",
    },
    {
      speaker: "Advisor",
      seconds: 16,
      text: "Absolutely — I'll send Form CRS, the brochure, and a short confirmation of the fee schedule after we wrap up.",
    },
    {
      speaker: "Client",
      seconds: 8,
      text: "Perfect. Looking forward to getting started.",
    },
  ];
}

function genericReviewDialogue(clientName: string, topics: string[]): Turn[] {
  const first = clientName.split(" ")[0] ?? clientName;
  const topicPhrase = topics.slice(0, 2).join(" and ") || "your accounts";
  return [
    {
      speaker: "Advisor",
      seconds: 16,
      text: `Hi ${first}, thanks for joining. I wanted to spend some time on ${topicPhrase} and make sure we capture anything you need in writing afterward.`,
    },
    {
      speaker: "Client",
      seconds: 12,
      text: "Appreciate that. I've had a few questions since our last conversation, so walking through it live helps.",
    },
    {
      speaker: "Advisor",
      seconds: 26,
      text: `Of course. On ${topics[0] ?? "the agenda item"}, here's where things stand today, and I'll flag anything that would change your fee or risk profile before we make a change.`,
    },
    {
      speaker: "Client",
      seconds: 14,
      text: "That makes sense. If we adjust anything, I want the rationale and the fee impact in an email.",
    },
    {
      speaker: "Advisor",
      seconds: 22,
      text: "Agreed. No guarantees on performance, and we'll stick to the advisory fee schedule already on file unless we agree otherwise in writing. I'll send a short summary of what we covered and any follow-ups.",
    },
    {
      speaker: "Client",
      seconds: 10,
      text: "Please send the follow-up in writing. That works for me.",
    },
    {
      speaker: "Advisor",
      seconds: 10,
      text: "Will do — you'll have it by end of day. Thanks again.",
    },
  ];
}

function pickTurns(
  clientName: string,
  meetingType: string,
  topics: readonly string[],
): Turn[] {
  const joined = topics.join(" ").toLowerCase();
  if (
    joined.includes("fee statement") ||
    joined.includes("distribution") ||
    (joined.includes("fee") && joined.includes("distribution"))
  ) {
    return feeAndDistributionDialogue(clientName);
  }
  if (
    joined.includes("rollover") ||
    meetingType.toLowerCase().includes("suitability")
  ) {
    return suitabilityRolloverDialogue(clientName);
  }
  if (meetingType.toLowerCase().includes("onboarding")) {
    return onboardingDialogue(clientName);
  }
  if (meetingType.toLowerCase().includes("annual")) {
    return annualReviewDialogue(clientName);
  }
  return genericReviewDialogue(clientName, [...topics]);
}

function findSegment(
  segments: SeedTranscriptSegment[],
  predicate: (s: SeedTranscriptSegment) => boolean,
): SeedTranscriptSegment {
  return segments.find(predicate) ?? segments[0]!;
}

export function buildRiactMeetingDialogue(args: {
  clientName: string;
  meetingType: string;
  topics: readonly string[];
}): SeedMeetingDialogue {
  const turns = pickTurns(args.clientName, args.meetingType, args.topics);
  const { segments, duration } = buildFromTurns(turns);

  const feeSeg = findSegment(
    segments,
    (s) =>
      /fee schedule|advisory fee|one percent|1 percent|billed quarterly/i.test(
        s.text,
      ),
  );
  const followSeg = findSegment(
    segments,
    (s) =>
      s.speaker === "Client" &&
      /send|email|writing|follow-up|follow up|comparison/i.test(s.text),
  );
  const recSeg = segments.find((s) =>
    /recommend|earmark|rollover|distribution/i.test(s.text),
  );

  const disclosure: SeedDisclosure = {
    text: "Advisory fee schedule reviewed",
    startTime: feeSeg.startTime,
    endTime: feeSeg.endTime,
    snippet: feeSeg.text,
    confidence: 0.94,
  };

  const followUp: SeedFollowUp = {
    text: followSeg.text.toLowerCase().includes("comparison")
      ? "Email fee / plan comparison"
      : "Email follow-up summary",
    startTime: followSeg.startTime,
    endTime: followSeg.endTime,
    snippet: followSeg.text,
    confidence: 0.91,
  };

  const recommendations = recSeg
    ? [
        {
          text: recSeg.text.slice(0, 120),
          startTime: recSeg.startTime,
          endTime: recSeg.endTime,
          snippet: recSeg.text,
          confidence: 0.86,
        },
      ]
    : [];

  return {
    transcript: { segments, duration },
    disclosure,
    followUp,
    recommendations,
  };
}
