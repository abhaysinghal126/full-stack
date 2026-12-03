import Joi from "joi";

const emailField = () =>
  Joi.string().trim().lowercase().email().max(255);

const passwordField = () =>
  Joi.string().min(8).max(128);

export const registerSchema = () =>
  Joi.object({
    email: emailField().required(),
    password: passwordField().required(),
  }).unknown(false);

export const loginSchema = () =>
  Joi.object({
    email: emailField().required(),
    password: Joi.string().required(),
  }).unknown(false);
