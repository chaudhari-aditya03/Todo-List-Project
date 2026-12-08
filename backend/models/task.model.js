const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    assignedTo: {
      type: String,
      required: [true, 'Assigned To is required.'],
      trim: true,
      maxlength: [120, 'Assigned To cannot exceed 120 characters.'],
    },
    status: {
      type: String,
      enum: ['Not Started', 'In Progress', 'Completed'],
      default: 'Not Started',
      required: true,
    },
    dueDate: {
      type: Date,
      required: [true, 'Due Date is required.'],
    },
    priority: {
      type: String,
      enum: ['Low', 'Normal', 'High'],
      default: 'Normal',
      required: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required.'],
      trim: true,
      maxlength: [2000, 'Description cannot exceed 2000 characters.'],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

module.exports = mongoose.model('Task', taskSchema);
