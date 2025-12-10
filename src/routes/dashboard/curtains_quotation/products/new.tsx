import { LoaderComponent } from '@/components/loader-component'
import { ProductFormPage } from '@/components/product_mangement/product-form-page'
import { useAuth } from '@/context/auth'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { api } from 'convex/_generated/api'
import { useMutation, useQuery } from 'convex/react'
import { Suspense } from 'react'
import { toast } from 'sonner'
import type { ProductFormValues } from '@/components/product_mangement/schemas'
import type { Id } from 'convex/_generated/dataModel'

export const Route = createFileRoute('/dashboard/curtains_quotation/products/new')({
	component: () => (
		<Suspense fallback={<LoaderComponent />}>
			<RouteComponent />
		</Suspense>
	),
})

function RouteComponent() {
	const { user } = useAuth()
	const navigate = useNavigate()
	const data = useQuery(api.product_categoreis.getProductAndCategories, {
		userId: user ? user._id : undefined,
	})
	const addProductMutation = useMutation(api.product_categoreis.addProduct)

	const handleSave = async (formData: ProductFormValues) => {
		if (!user) return

		try {
			await addProductMutation({
				name: formData.name,
				basePrice: formData.basePrice,
				leadTime: formData.leadTime,
				minimumQty: formData.minimumQty,
				priceType: formData.priceType,
				specialConditions: formData.specialConditions,
				priceMatrix: formData.priceMatrix,
				addOns: formData.addOns,
				categoryId: formData.categoryId as Id<'categories'>,
			})
			toast.success('Product created successfully')
			navigate({ to: '/dashboard/curtains_quotation/products' })
		} catch (error) {
			console.error('Error creating product:', error)
			toast.error('Failed to create product. Please try again.')
		}
	}

	if (!data) return <LoaderComponent />

	return <ProductFormPage onSave={handleSave} categories={data.categories} />
}
