const { z } = require('zod');

const email = z.string().trim().toLowerCase().email('Enter a valid email address');
const password = z.string().min(8, 'Password must be at least 8 characters').max(128);

const register = z.object({
  name: z.string().trim().min(1, 'Name is required').max(80),
  email,
  password,
});
const login = z.object({ email, password: z.string().min(1, 'Password is required') });

const docContent = z
  .object({ type: z.literal('doc'), content: z.array(z.any()).optional() })
  .passthrough();
const title = z.string().trim().min(1, 'Title cannot be empty').max(200, 'Title is too long');

const createDoc = z.object({ title: title.optional(), content: docContent.optional() });
const updateDoc = z
  .object({ title: title.optional(), content: docContent.optional() })
  .refine((v) => v.title !== undefined || v.content !== undefined, 'Nothing to update');

const permission = z.enum(['editor', 'viewer'], { message: 'Permission must be "editor" or "viewer"' });
const createShare = z.object({ email, permission });
const updateShare = z.object({ permission });

module.exports = { register, login, createDoc, updateDoc, createShare, updateShare };
