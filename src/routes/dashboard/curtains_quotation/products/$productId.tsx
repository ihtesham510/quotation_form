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

export const Route = createFileRoute('/dashboard/curtains_quotation/products/$productId')({
	component: () => (
		<Suspense fallback={<LoaderComponent />}>
			<RouteComponent />
		</Suspense>
	),
})

function RouteComponent() {
	const { productId } = Route.useParams()
	const { user } = useAuth()
	const navigate = useNavigate()
	const data = useQuery(api.product_categoreis.getProductAndCategories, {
		userId: user ? user._id : undefined,
	})
	const updateProductMutation = useMutation(api.product_categoreis.updateProduct)

	const product = data?.products.find(p => p._id === productId)

	const handleSave = async (formData: ProductFormValues) => {
		if (!user) return

		try {
			await updateProductMutation({
				productId: productId as any,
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
			toast.success('Product updated successfully')
			navigate({ to: '/dashboard/curtains_quotation/products' })
		} catch (error) {
			console.error('Error updating product:', error)
			toast.error('Failed to update product. Please try again.')
		}
	}

	if (!data) return <LoaderComponent />
	if (!product) {
		toast.error('Product not found')
		navigate({ to: '/dashboard/curtains_quotation/products' })
		return null
	}

	return <ProductFormPage onSave={handleSave} categories={data.categories} defaultValues={product} />
}
