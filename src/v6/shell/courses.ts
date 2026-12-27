// Connects the course library to the account's newest published copies. Whatever opens courses imports this; the sign-in does not need it.
import { supabase } from '../../auth/client';
import { connectCourses } from '../../curriculum/lessons';
import { deviceStorage } from '../../deviceStorage';

if (supabase) connectCourses(supabase as never, deviceStorage); // courses: the newest published copy, else the shipped one (06-CONTENT-LIBRARY.md section 9)
