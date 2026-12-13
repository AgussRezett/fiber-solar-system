import { Fragment } from 'react';

/**
 * A message with `**bold**` parts, so translations can stress words
 * without markup or splitting the sentence into pieces.
 */
const RichText = ({ text }: { text: string }) => (
  <>
    {text.split('**').map((part, index) =>
      // Odd parts are the ones between a pair of **.
      index % 2 === 1 ? (
        <strong key={index}>{part}</strong>
      ) : (
        <Fragment key={index}>{part}</Fragment>
      )
    )}
  </>
);

export default RichText;
