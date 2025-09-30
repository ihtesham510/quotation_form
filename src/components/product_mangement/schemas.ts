import { z } from 'zod'

export const categorySchema = z.object({
	title: z.string().min(1, 'Title is required').max(100, 'Title must be less than 100 characters'),
	description: z.string().min(1, 'Description is required').max(500, 'Description must be less than 500 characters'),
})

export const productSchema = z
	.object({
		categoryId: z.string().min(1, 'Category is required'),
		name: z.string().min(1, 'Product name is required').max(200, 'Name must be less than 200 characters'),
		priceType: z.enum(['sqm', 'each', 'matrix', 'linear_meter'], {
			required_error: 'Price type is required',
		}),
		basePrice: z.number(),
		minimumQty: z.number().int().min(1, 'Minimum quantity must be at least 1'),
		leadTime: z.string().min(1, 'Lead time is required').max(100, 'Lead time must be less than 100 characters'),
		specialConditions: z.string().max(1000, 'Special conditions must be less than 1000 characters').optional(),
		priceMatrix: z.optional(
			z.array(
				z.object({
					height: z.number(),
					width: z.number(),
					price: z.number(),
				}),
			),
		),
		addOns: z.optional(
			z.array(
				z.object({
					name: z.string(),
					description: z.string(),
					price: z.number(),
					priceType: z.enum(['fixed', 'multiplyer', 'sqm', 'linear_meter'], {
						required_error: 'Price Type is Required',
					}),
					dependencies: z.optional(
						z.array(
							z.object({
								minHeight: z.optional(z.number()),
								minWidth: z.optional(z.number()),
								maxHeight: z.optional(z.number()),
								maxWidth: z.optional(z.number()),
								price: z.number(),
							}),
						),
					),
					required: z.boolean(),
					defaultSelected: z.boolean(),
				}),
			),
		),
	})
	.superRefine(({ addOns, ...data }, ctx) => {
		if (data.priceType !== 'matrix' && data.basePrice === 0) {
			ctx.addIssue({
				code: z.ZodIssueCode.custom,
				message: 'Base Price must be greater than Zero',
				path: ['basePrice'],
			})
		}
		if (addOns) {
			addOns.forEach((addOn, addOnIndex) => {
				if (addOn.dependencies) {
					addOn.dependencies.forEach((dep, depIndex) => {
						if (!dep.maxWidth && !dep.maxHeight && !dep.minWidth && !dep.minHeight) {
							ctx.addIssue({
								code: z.ZodIssueCode.custom,
								message: 'At least one factor (minHeight, minWidth, maxHeight, or maxWidth) is required',
								path: ['addOns', addOnIndex, 'dependencies', depIndex],
							})
						}
					})
				}
			})
		}
	})

export type CategoryFormValues = z.infer<typeof categorySchema>
export type ProductFormValues = z.infer<typeof productSchema>
