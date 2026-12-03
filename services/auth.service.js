// Esboço futuro: o model não devolve senha em texto puro; deve armazenar passwordHash.
// const usersModel = require('../models/users.model');
// const passwordHasher = require('../utils/password-hasher');
//
// async function authenticate(email, password) {
//   const users = await usersModel.findAll();
//   const matchingUser = users.find(
//     (user) => user.email.toLowerCase() === email.trim().toLowerCase()
//   );
//   if (!matchingUser) return null;
//
//   const user = await usersModel.findById(matchingUser.id);
//   if (!user || !(await passwordHasher.compare(password, user.passwordHash))) return null;
//   return { id: user.id, nome: user.nome };
// }
