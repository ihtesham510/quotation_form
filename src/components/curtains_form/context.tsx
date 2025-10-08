import { createContext, useContext, useState, type Dispatch, type PropsWithChildren, type SetStateAction } from 'react'
import type { ProductDatabase, QuoteData } from './types'
import { useAuth } from '@/context/auth'
import { useQuery } from 'convex-helpers/react/cache'
import { api } from 'convex/_generated/api'

interface QuotationContext {
	currentStep: number
	setCurrentStep: Dispatch<SetStateAction<number>>
	errors: Record<string, string>
	setErrors: Dispatch<SetStateAction<Record<string, string>>>
	quoteData: QuoteData
	setQuoteData: Dispatch<SetStateAction<QuoteData>>
	productDatabase: ProductDatabase
	validateStep: (step: number) => boolean
}
const context = createContext<QuotationContext | null>(null)

export function CurtainsQuotationContextProvider({ children }: PropsWithChildren) {
	// quries
	const { user } = useAuth()
	const productDatabase = useQuery(api.product_categoreis.getProductAndCategories, {
		userId: user ? user._id : undefined,
	})

	const [currentStep, setCurrentStep] = useState(1)
	const [quoteData, setQuoteData] = useState<QuoteData>({
		customer: {
			name: '',
			email: '',
			phone: '',
			address: '',
			projectAddress: '',
		},
		products: [],
		addOns: [],
		customServices: [],
		discountType: 'percentage',
		discountValue: 0,
		discountReason: '',
		taxRate: 10,
		paymentTerms: 'Net 30 days',
		quoteDate: new Date().toISOString().split('T')[0],
		gstEnabled: false,
		gstRate: 10,
		markupEnabled: false,
		markupType: 'percentage',
		markupValue: 0,
	})

	const [errors, setErrors] = useState<Record<string, string>>({})

	const validateStep = (step: number): boolean => {
		const newErrors: Record<string, string> = {}

		switch (step) {
			case 1:
				if (!quoteData.customer.name) newErrors.customerName = 'Customer name is required'
				if (!quoteData.customer.email) newErrors.customerEmail = 'Email is required'
				if (!quoteData.customer.phone) newErrors.customerPhone = 'Phone is required'
				break
			case 2:
				if (quoteData.products.length === 0) newErrors.products = 'At least one product is required'
				quoteData.products.forEach((product, productIndex) => {
					const productInfo = productDatabase?.products.find(p => p._id === product.productId)
					if (productInfo?.priceType === 'sqm') {
						if (!product.width || product.width <= 0) {
							newErrors[`product${productIndex}Width`] = 'Width must be greater than 0'
						}
						if (!product.height || product.height <= 0) {
							newErrors[`product${productIndex}Height`] = 'Height must be greater than 0'
						}
					}
				})
				break
		}

		setErrors(newErrors)
		return Object.keys(newErrors).length === 0
	}
	if (productDatabase && user) {
		return (
			<context.Provider
				value={{
					productDatabase,
					validateStep,
					quoteData,
					setQuoteData,
					currentStep,
					setCurrentStep,
					errors,
					setErrors,
				}}
			>
				{children}
			</context.Provider>
		)
	}
}

export function useCurtainQuoteContext() {
	const ctx = useContext(context)
	if (!ctx) {
		throw new Error('useCurtainQuoteContext must be used inside CurtainsQuotationContextProvider')
	}
	return ctx
}
