import type {
  IdentityOptionDefinition,
  Project,
} from '../../schema/entities'
import { IDENTITY_IDS } from './identityIds'

function option(
  item: IdentityOptionDefinition,
): IdentityOptionDefinition {
  return item
}

export function buildAgeBrackets(): IdentityOptionDefinition[] {
  return [
    option({
      id: IDENTITY_IDS.ageChild,
      name: 'Child',
      description: 'Typically under 13.',
      conversationTag: 'age_child',
      enabled: true,
      sortOrder: 0,
    }),
    option({
      id: IDENTITY_IDS.ageTeen,
      name: 'Teen',
      description: 'Roughly 13–17.',
      conversationTag: 'age_teen',
      enabled: true,
      sortOrder: 1,
    }),
    option({
      id: IDENTITY_IDS.ageYoungAdult,
      name: 'Young adult',
      description: 'Roughly 18–25.',
      conversationTag: 'age_young_adult',
      enabled: true,
      sortOrder: 2,
    }),
    option({
      id: IDENTITY_IDS.ageAdult,
      name: 'Adult',
      description: 'Roughly 26–44.',
      conversationTag: 'age_adult',
      enabled: true,
      sortOrder: 3,
    }),
    option({
      id: IDENTITY_IDS.ageMiddleAged,
      name: 'Middle-aged',
      description: 'Roughly 45–59.',
      conversationTag: 'age_middle_aged',
      enabled: true,
      sortOrder: 4,
    }),
    option({
      id: IDENTITY_IDS.ageSenior,
      name: 'Senior',
      description: '60 and older.',
      conversationTag: 'age_senior',
      enabled: true,
      sortOrder: 5,
    }),
  ]
}

export function buildGenders(): IdentityOptionDefinition[] {
  return [
    option({
      id: IDENTITY_IDS.genderFemale,
      name: 'Female',
      description: 'Woman / girl (as the character identifies).',
      conversationTag: 'gender_female',
      enabled: true,
      sortOrder: 0,
    }),
    option({
      id: IDENTITY_IDS.genderMale,
      name: 'Male',
      description: 'Man / boy (as the character identifies).',
      conversationTag: 'gender_male',
      enabled: true,
      sortOrder: 1,
    }),
  ]
}

export function buildSexualAttractions(): IdentityOptionDefinition[] {
  return [
    option({
      id: IDENTITY_IDS.attractionMen,
      name: 'Men',
      description: 'Attracted to men.',
      conversationTag: 'attraction_men',
      compatibleGenderIds: [IDENTITY_IDS.genderMale],
      enabled: true,
      sortOrder: 0,
    }),
    option({
      id: IDENTITY_IDS.attractionWomen,
      name: 'Women',
      description: 'Attracted to women.',
      conversationTag: 'attraction_women',
      compatibleGenderIds: [IDENTITY_IDS.genderFemale],
      enabled: true,
      sortOrder: 1,
    }),
    option({
      id: IDENTITY_IDS.attractionNonbinary,
      name: 'Non-binary people',
      description: 'Attracted to non-binary people.',
      conversationTag: 'attraction_nonbinary',
      compatibleGenderIds: [],
      enabled: true,
      sortOrder: 2,
    }),
  ]
}

export function buildIdentityLibraries(): Pick<
  Project,
  'ageBrackets' | 'genders' | 'sexualAttractions'
> {
  return {
    ageBrackets: buildAgeBrackets(),
    genders: buildGenders(),
    sexualAttractions: buildSexualAttractions(),
  }
}

export function ensureProjectIdentityLibraries(
  project: Pick<
    Project,
    'ageBrackets' | 'genders' | 'sexualAttractions'
  >,
): Pick<Project, 'ageBrackets' | 'genders' | 'sexualAttractions'> {
  const defaults = buildIdentityLibraries()
  return {
    ageBrackets:
      project.ageBrackets?.length > 0
        ? project.ageBrackets
        : defaults.ageBrackets,
    genders: project.genders?.length > 0 ? project.genders : defaults.genders,
    sexualAttractions:
      project.sexualAttractions?.length > 0
        ? project.sexualAttractions
        : defaults.sexualAttractions,
  }
}