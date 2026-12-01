import Joi from "joi";

// Computed at validation time so the upper bound stays correct across years
const maxYear = () => new Date().getFullYear() + 5;

const titleField = () => Joi.string().trim().min(1).max(255);
const directorField = () => Joi.string().trim().min(1).max(255);
const yearField = () => Joi.number().integer().min(1888).max(maxYear()).strict();

export const movieCreateSchema = () =>
  Joi.object({
    title: titleField().required(),
    director: directorField().required(),
    year: yearField().required(),
  }).unknown(false);

export const movieUpdateSchema = () =>
  Joi.object({
    title: titleField(),
    director: directorField(),
    year: yearField(),
  })
    .min(1)
    .unknown(false);
