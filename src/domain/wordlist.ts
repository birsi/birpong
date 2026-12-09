import { englishDataset, englishRecommendedTransformers, RegExpMatcher } from "obscenity";

// English swear words and slurs from the obscenity package, including leetspeak spellings
// ("sh1t"). Other languages are not covered.
const matcher = new RegExpMatcher({
  ...englishDataset.build(),
  ...englishRecommendedTransformers,
});

/** Whether the name contains an English swear word or slur. */
export const onWordlist = (name: string): boolean => matcher.hasMatch(name);
