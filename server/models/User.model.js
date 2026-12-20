import { Schema, model } from 'mongoose';

const userSchema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: {
    type: String,
    select: false,
    required() {
      return !this.googleSub;
    },
  },
  googleSub: { type: String, unique: true, sparse: true, select: false },
  monthlyBudget: { type: Number, min: 0, default: 0 },
  createdAt: { type: Date, default: Date.now },
});

export default model('User', userSchema);
