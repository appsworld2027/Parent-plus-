// Theme & Persona Engine (persona part) and Coach Profile store: public interface.
export { derivePersona } from './derive';
export type { AvatarStyle, CoachType, Persona, PersonaInput, PersonaOverrides, Provenance } from './derive';
// W2.14 / W2.6 (lane L3): declared coach type (five types, never inferred) and the stored-row mapping.
export { COACH_TYPE_LABELS, COACH_TYPE_NOTES, DECLARED_COACH_TYPES, declaredCoachType, declaredTeachingFields, AGE_GROUPS, TEACHING_MODES, TEACH_STYLES, isDeclaredCoachType, isStampText, patchError, DISPLAY_NAME_CONTACT, prefersOriginalLook, prefsOf, storedToOverrides, SPOKEN_LANGUAGES, profileSaved, declaredLanguages } from './declared';
export type { AgeGroup, TeachingFields, TeachingMode, TeachStyle, DeclaredCoachType, SpokenLanguage, NameContext, PersonaPatch, PersonaPrefs, StoredPersona } from './declared';
// W2.6 persona service (the only database access in this module).
export { loadPersona, resetAllPersona, resetPersona, RESET_ALL, saveDeclaredCoachType, savePersona, savePersonaPatch, setOriginalLook, loadNameContext } from './service';
export type { LoadedPersona, PersonaClient, ReadClient as PersonaReadClient, RpcLike as PersonaRpcClient, SaveResult } from './service';
