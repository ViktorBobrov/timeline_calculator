import { toggleIsoInList } from './timeline-params.js';

export function createInitialState(params) {
  return { form: params, committedDays: params.days };
}

export function timelineFormReducer(state, action) {
  switch (action.type) {
    case 'typeDays':
      return { ...state, form: { ...state.form, days: action.value } };
    case 'commitDays':
      return state.committedDays === state.form.days
        ? state
        : { ...state, committedDays: state.form.days };
    case 'patch':
      return {
        form: { ...state.form, ...action.partial },
        committedDays: state.form.days,
      };
    case 'toggleExclusion': {
      const key = action.country === 'ru' ? 'ruExclusions' : 'byExclusions';
      return {
        form: {
          ...state.form,
          [key]: toggleIsoInList(state.form[key], action.iso),
        },
        committedDays: state.form.days,
      };
    }
    default:
      return state;
  }
}