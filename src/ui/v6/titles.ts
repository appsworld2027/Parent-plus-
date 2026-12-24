// The page title of each screen: what kind of screen it is, never a name of a child, a parent, a class or the coach. The browser keeps titles in its history, also after sign-out.
// By the screen's testID. A screen that is not here is called by the app's name alone, so a new one cannot say too much by accident.
import type { AppTextKey } from '../../library';

export const SCREEN_TITLES: Readonly<Record<string, AppTextKey>> = {
  'v6-account': 'auth.create-account', 'v6-check-email': 'auth.check-your-email', 'v6-new-password': 'auth.new-password', 'v6-recover': 'auth.forgot-password', 'v6-profile': 'common.your-profile', 'v6-academy': 'b_academy.name-your-academy',
  'v6-invite-loading': 'a_invite.your-invitation', 'v6-invite-bad': 'a_invite.your-invitation', 'v6-invite': 'a_invite.your-invitation', 'v6-verify': 'a_verify.verify-your-number', 'v6-role': 'a_role.your-role', 'v6-profile-wait': 'common.your-profile', 'v6-assigned': 'a_assigned.your-classes',
  'v6-a_invite': 'a_invite.your-invitation', 'v6-a_verify': 'a_verify.verify-your-number', 'v6-a_role': 'a_role.your-role', 'v6-a_profile': 'common.your-profile', 'v6-a_assigned': 'a_assigned.your-classes',
  'v6-b_schedule': 'b_schedule.tell-us-when-you-teach', 'v6-b_review': 'common.your-week', 'v6-build': 'build.building-your-coaching-space', 'v6-profprev': 'profprev.your-coaching-page-is-ready', 'v6-personalise': 'common.make-it-yours', 'v6-library': 'library.library',
  'v6-today': 'common.today', 'v6-classes': 'common.classes', 'v6-class': 'common.classes', 'v6-cancel': 'cancel.select-a-class', 'v6-attendance': 'common.attendance', 'v6-plan': 'common.your-plan', 'v6-prep': 'prep.prepare-your-class', 'v6-try': 'common.try-this-today', 'v6-ideas': 'common.ideas', 'v6-roadmap': 'roadmap.your-4-week-plan',
  'v6-students': 'common.students', 'v6-addstudents': 'addstudents.add-students', 'v6-student': 'common.students', 'v6-feedback': 'common.feedback', 'v6-review': 'review.review-and-approve', 'v6-sent': 'common.feedback', 'v6-par_update': 'sent.parent-plus-view',
  'v6-growth': 'common.growth', 'v6-glance': 'common.at-a-glance', 'v6-observe': 'observe.schedule-observations', 'v6-sim': 'sim.growth-simulator', 'v6-opps': 'opps.expansion-opportunities', 'v6-fees': 'fees.fees', 'v6-settings': 'settings.settings', 'v6-notif': 'common.notifications', 'v6-menu': 'common.menu',
  'v6-page': 'page.your-coaching-page', 'v6-kit': 'kit.marketing-kit', 'v6-card': 'card.digital-visiting-card', 'v6-qr': 'common.qr-code', 'v6-wa': 'common.whatsapp-kit', 'v6-brochure': 'brochure.programme-brochure', 'v6-creative': 'creative.marketing-poster', 'v6-share': 'share.create-share', 'v6-inbox': 'inbox.enquiries', 'v6-assistant': 'common.attendance',
};
