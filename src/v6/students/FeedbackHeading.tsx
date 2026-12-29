// The heading of both parts of Feedback, and under it the pictures that have not gone to a parent. They stand here, not in a part: each part draws its heading always, also while it loads or could not be read, and in one place, so that what the coach answers there stays when the rest arrives.
import React from 'react';
import { WaitingPictures } from '../picture/NotYet';
import { Heading } from './Heading';

export function FeedbackHeading(props: React.ComponentProps<typeof Heading>) { return <><Heading {...props} /><WaitingPictures /></>; }
