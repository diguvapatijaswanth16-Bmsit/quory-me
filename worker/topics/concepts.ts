import type { TopicConceptSeed } from '../topics-ap10-seed.ts';
import { concepts as ch01 } from './ap10-ch01.ts';
import { concepts as ch02 } from './ap10-ch02.ts';
import { concepts as ch03 } from './ap10-ch03.ts';
import { concepts as ch04 } from './ap10-ch04.ts';
import { concepts as ch05 } from './ap10-ch05.ts';
import { concepts as ch06 } from './ap10-ch06.ts';
import { concepts as ch07 } from './ap10-ch07.ts';
import { concepts as ch08 } from './ap10-ch08.ts';
import { concepts as ch09 } from './ap10-ch09.ts';
import { concepts as ch10 } from './ap10-ch10.ts';
import { concepts as ch11 } from './ap10-ch11.ts';
import { concepts as ch12 } from './ap10-ch12.ts';
import { concepts as ch13 } from './ap10-ch13.ts';
import { concepts as ch14 } from './ap10-ch14.ts';

// Every chapter of the AP SSC Class 10 maths textbook, in printed order.
export const TOPIC_CONCEPTS: Record<string, TopicConceptSeed[]> = {
  ch10_real: ch01,
  ch10_sets: ch02,
  ch10_poly: ch03,
  ch10_lin2: ch04,
  ch10_quad: ch05,
  ch10_prog: ch06,
  ch10_coord: ch07,
  ch10_sim: ch08,
  ch10_circle: ch09,
  ch10_mens: ch10,
  ch10_trig: ch11,
  ch10_trigapp: ch12,
  ch10_prob: ch13,
  ch10_stats: ch14,
};
