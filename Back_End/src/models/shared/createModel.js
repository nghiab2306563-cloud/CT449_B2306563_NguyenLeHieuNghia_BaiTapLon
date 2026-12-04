const mongoose = require('mongoose');
const { Schema } = mongoose;

function createModel(name, fields, configure) {
  const schema = new Schema(fields, { collection: name, timestamps: true, strict: 'throw' });
  if (configure) configure(schema);
  return mongoose.model(name, schema);
}


module.exports = createModel;
