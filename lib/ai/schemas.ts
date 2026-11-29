import { z } from "zod";

// Every LLM response is validated against these before the UI renders it.

export const CornellSchema = z.object({
  questions: z.array(z.string().max(200)).min(2).max(8).describe("Key questions / cues for the left column"),
  bullets: z.array(z.string().max(400)).min(3).max(16).describe("Main notes as short bullets"),
  summary: z.array(z.string().max(300)).length(3).describe("Exactly three summary lines"),
});

export const LectureAnalysisSchema = z.object({
  notes: CornellSchema,
  terms: z
    .array(
      z.object({
        term: z.string().max(80),
        explanation: z.string().max(400).describe("Exactly two short lines separated by \\n, in the student's reply language"),
        t: z.number().nullable().describe("The [t=SECONDS] number of the line where the term was used"),
      }),
    )
    .max(10),
  tasks: z
    .array(
      z.object({
        kind: z.enum(["test", "homework"]),
        title: z.string().max(160).describe("Short English title, e.g. 'Unit test: thermodynamics'"),
        dueText: z.string().max(120).describe("The exact words the teacher used for the deadline, e.g. 'kal 2 baje'"),
        date: z.string().nullable().describe("Resolved date YYYY-MM-DD relative to the lecture date, or null if not said"),
        time: z.string().nullable().describe("24h HH:mm if a time was said (best guess), else null"),
        ambiguousTime: z.boolean().describe("true if a time was said without AM/PM context, e.g. '2 baje'"),
        t: z.number().nullable(),
      }),
    )
    .max(10),
});

export const QuizSchema = z.object({
  questions: z
    .array(
      z.object({
        q: z.string().max(300),
        options: z.array(z.string().max(120)).length(4),
        answerIndex: z.number().int().min(0).max(3),
        explanation: z.string().max(250).describe("One line"),
      }),
    )
    .length(5),
});

export const DoubtSchema = z.object({
  coveredInClass: z.boolean().describe("true only if the transcript actually covers the question"),
  answer: z.string().max(900).describe("Short spoken answer (2-4 sentences) in the same language and style the student used"),
  timestamps: z.array(z.number()).max(3).describe("Seconds timestamps of the most relevant transcript lines"),
  generalAnswer: z.string().max(900).nullable().describe("If not covered: a general explanation, else null"),
});

export const GradeSchema = z.object({
  chosenIndex: z.number().int().min(-1).max(3).describe("Which option (0-3) the spoken answer matches, -1 if none"),
});

export type LectureAnalysis = z.infer<typeof LectureAnalysisSchema>;
