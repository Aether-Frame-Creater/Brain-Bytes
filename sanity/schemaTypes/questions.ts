import { defineField, defineType } from "sanity";

export default defineType({
  name: "questions",
  title: "Questions",
  type: "document",
  fields: [
    defineField({
      name: "question",
      title: "Question",
      type: "string",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "answers",
      title: "Answers",
      type: "array",
      of: [{ type: "string" }],
      validation: (Rule) => Rule.required().min(2),
    }),
    defineField({
      name: "correctAnswer",
      title: "Correct Answer", // ← singular, not plural
      type: "string",
      validation: (Rule) => Rule.required(),
    }),
  ],
});
