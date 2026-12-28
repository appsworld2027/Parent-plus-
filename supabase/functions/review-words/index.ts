// Off unless the server's settings say otherwise (services.ts). Free services that keep nothing, only.
import { createReviewWords } from './handler.ts';
import { serve } from '../_shared/review/server.ts';
serve(createReviewWords);
