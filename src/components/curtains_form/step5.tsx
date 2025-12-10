import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import {
	Field,
	FieldGroup,
	FieldLabel,
	FieldContent,
} from '@/components/ui/field'
import { Item, ItemGroup, ItemContent, ItemTitle, ItemDescription, ItemHeader, ItemActions } from '@/components/ui/item'
import type { SelfContainedQuoteData } from './types'
import {
	calculateDiscount,
	calculateTotal,
	calculateProductTotal,
	calculateProductGST,
	calculateAddOnTotal,
	calculateAddOnGST,
	calculateCustomServiceTotal,
	calculateCustomServiceGST,
	calculateTotalMarkup,
	calculateProductEffectiveBasePrice,
	calculateSubtotalBeforeAll,
	calculateTotalGST,
	calculateProductOriginalBasePrice,
	calculateAddOnBaseTotal,
	calculateProductTotalAfterMarkup,
	isProductPricingValid,
	getInvalidPricingProducts,
} from './calculations'
import { DownloadIcon, SaveIcon, AlertTriangle, CheckCircle, Info } from 'lucide-react'
import { useCurtainQuoteContext } from './context'

interface Step5Props {
	onSaveQuote?: (data: SelfContainedQuoteData) => void
	onGeneratePDF?: (data: SelfContainedQuoteData) => void
	onEmail?: (data: SelfContainedQuoteData) => void
}

export function Step5QuotePreview({ onSaveQuote, onGeneratePDF, onEmail }: Step5Props) {
	const { quoteData, productDatabase } = useCurtainQuoteContext()

	const invalidProducts = getInvalidPricingProducts(quoteData, productDatabase)
	const hasValidProducts = quoteData.products.some(product => isProductPricingValid(product, productDatabase))
	const totalValidProducts = quoteData.products.filter(product =>
		isProductPricingValid(product, productDatabase),
	).length

	const selfContainedData: SelfContainedQuoteData = {
		id: Date.now().toString(),
		savedAt: new Date().toISOString(),
		customer: { ...quoteData.customer },
		quoteDate: quoteData.quoteDate,
		paymentTerms: quoteData.paymentTerms,
		products: quoteData.products
			.filter(product => isProductPricingValid(product, productDatabase)) // Only include valid products
			.map(product => {
				const productInfo = productDatabase.products.find(p => p._id === product.productId)
				const basePrice = calculateProductOriginalBasePrice(product, productDatabase)
				const effectivePrice = calculateProductEffectiveBasePrice(product, quoteData, productDatabase)
				const total = calculateProductTotal(
					product,
					quoteData.gstEnabled,
					quoteData.gstRate,
					productDatabase,
					quoteData,
				)
				const gstAmount = calculateProductGST(
					product,
					quoteData.gstEnabled,
					quoteData.gstRate,
					productDatabase,
					quoteData,
				)

				return {
					id: product.id,
					name: productInfo?.name || 'Unknown Product',
					categoryName:
						productDatabase.categories.find(c => c._id === productInfo?.categoryId)?.name || 'Unknown Category',
					priceType: productInfo?.priceType || 'each',
					label: product.label,
					basePrice,
					effectivePrice,
					width: product.width,
					height: product.height,
					quantity: product.quantity,
					color: product.color,
					addOn: product.selectedAddOns?.map(addOn => ({
						name: addOn.name,
						price: addOn.price,
					})),
					controlType: product.controlType,
					installation: product.installation,
					specialFeatures: product.specialFeatures,
					total,
					gstAmount,
				}
			}),

		addOns: quoteData.addOns.map(addOn => {
			const total = calculateAddOnTotal(addOn, quoteData.gstEnabled, quoteData.gstRate)
			const gstAmount = calculateAddOnGST(addOn, quoteData.gstEnabled, quoteData.gstRate)

			return {
				...addOn,
				total,
				gstAmount,
			}
		}),

		customServices: quoteData.customServices.map(service => {
			const total = calculateCustomServiceTotal(service, quoteData.gstEnabled, quoteData.gstRate)
			const gstAmount = calculateCustomServiceGST(service, quoteData.gstEnabled, quoteData.gstRate)

			return {
				...service,
				total,
				gstAmount,
			}
		}),

		pricing: {
			subtotalBeforeMarkupAndDiscount: calculateSubtotalBeforeAll(quoteData, productDatabase),
			totalMarkup: calculateTotalMarkup(quoteData, productDatabase),
			discountType: quoteData.discountType,
			discountValue: quoteData.discountValue,
			discountReason: quoteData.discountReason,
			discountAmount: calculateDiscount(quoteData, productDatabase),
			gstEnabled: quoteData.gstEnabled,
			gstRate: quoteData.gstRate,
			totalGST: calculateTotalGST(quoteData, productDatabase),
			grandTotal: calculateTotal(quoteData, productDatabase),
		},
	}

	const canGenerateQuote = hasValidProducts && selfContainedData.pricing.grandTotal > 0

	return (
		<div className='space-y-6'>
			<div className='flex items-center justify-between'>
				<h3 className='text-lg font-semibold'>Quote Preview</h3>
				{quoteData.products.length > 0 && (
					<div className='flex items-center gap-2'>
						{canGenerateQuote ? (
							<Badge variant='default' className='flex items-center gap-1'>
								<CheckCircle className='h-3 w-3' />
								Ready to Generate
							</Badge>
						) : (
							<Badge variant='destructive' className='flex items-center gap-1'>
								<AlertTriangle className='h-3 w-3' />
								Pricing Issues
							</Badge>
						)}
					</div>
				)}
			</div>

			{/* Invalid Products Alert */}
			{invalidProducts.length > 0 && (
				<Alert variant='destructive'>
					<AlertTriangle className='h-4 w-4' />
					<AlertDescription>
						<div className='space-y-2'>
							<p className='font-medium'>
								{invalidProducts.length} product
								{invalidProducts.length !== 1 ? 's' : ''} cannot be priced and will be excluded from the quote:
							</p>
							<ul className='list-disc list-inside space-y-1'>
								{invalidProducts.map(product => (
									<li key={product.id} className='text-sm'>
										<strong>{product.name}</strong>: {product.reason}
									</li>
								))}
							</ul>
							<p className='text-sm'>Please fix these pricing issues before generating the final quote.</p>
						</div>
					</AlertDescription>
				</Alert>
			)}

			<Card>
				<CardHeader>
					<CardTitle className='text-base'>Customer Information</CardTitle>
				</CardHeader>
				<CardContent>
					<FieldGroup className='space-y-2'>
						<Field orientation='horizontal'>
							<FieldLabel>Name:</FieldLabel>
							<FieldContent>{quoteData.customer.name}</FieldContent>
						</Field>
						<Field orientation='horizontal'>
							<FieldLabel>Email:</FieldLabel>
							<FieldContent>{quoteData.customer.email}</FieldContent>
						</Field>
						<Field orientation='horizontal'>
							<FieldLabel>Phone:</FieldLabel>
							<FieldContent>{quoteData.customer.phone}</FieldContent>
						</Field>
						{quoteData.customer.address && (
							<Field orientation='horizontal'>
								<FieldLabel>Address:</FieldLabel>
								<FieldContent>{quoteData.customer.address}</FieldContent>
							</Field>
						)}
						{quoteData.customer.projectAddress && (
							<Field orientation='horizontal'>
								<FieldLabel>Project Address:</FieldLabel>
								<FieldContent>{quoteData.customer.projectAddress}</FieldContent>
							</Field>
						)}
					</FieldGroup>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle className='text-base'>
						Product Breakdown{quoteData.gstEnabled && ' (Incl. GST)'}
						{totalValidProducts < quoteData.products.length && (
							<span className='text-sm font-normal text-muted-foreground ml-2'>
								({totalValidProducts} of {quoteData.products.length} products shown)
							</span>
						)}
					</CardTitle>
				</CardHeader>
				<CardContent className='space-y-4'>
					{!hasValidProducts ? (
						<p className='text-muted-foreground'>No products with valid pricing in this quote.</p>
					) : (
						<ItemGroup>
							{quoteData.products
								.filter(product => isProductPricingValid(product, productDatabase))
								.map(product => {
									const productInfo = productDatabase.products.find(p => p._id === product.productId)
									const sqm = (product.width / 1000) * (product.height / 1000)
									const baseTotal = calculateProductTotalAfterMarkup(product, quoteData, productDatabase)
									const gstAmount = calculateProductGST(
										product,
										quoteData.gstEnabled,
										quoteData.gstRate,
										productDatabase,
										quoteData,
									)
									const totalWithGST = calculateProductTotal(
										product,
										quoteData.gstEnabled,
										quoteData.gstRate,
										productDatabase,
										quoteData,
									)

									const originalPrice = calculateProductOriginalBasePrice(product, productDatabase)

									return (
										<Item key={product.id} variant='outline' className='pb-4'>
											<ItemHeader>
												<ItemContent>
													<ItemTitle>{product.label}</ItemTitle>
													<ItemDescription>
														<div className='flex items-center gap-2 mt-1'>
															<span className='text-sm text-muted-foreground'>
																{productInfo?.name || 'Unknown Product'}
															</span>
															<Badge variant='outline' className='text-xs'>
																{productInfo?.priceType}
															</Badge>
															<span className='text-sm text-muted-foreground'>Qty: {product.quantity}</span>
														</div>
													</ItemDescription>
												</ItemContent>
												<ItemActions>
													<div className='text-right'>
														<div className='font-semibold text-lg'>${totalWithGST.toFixed(2)}</div>
														{quoteData.gstEnabled && gstAmount > 0 && (
															<div className='text-xs text-muted-foreground'>
																Base: ${baseTotal.toFixed(2)} + GST: ${gstAmount.toFixed(2)}
															</div>
														)}
													</div>
												</ItemActions>
											</ItemHeader>
											<ItemContent>
												{/* Pricing Details */}
												<div className='grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-muted-foreground'>
													<div>
														{productInfo?.priceType === 'sqm' && (
															<p>
																Dimensions: {product.width / 1000}m × {product.height / 1000}m ({sqm.toFixed(2)} sqm)
															</p>
														)}
														{productInfo?.priceType === 'linear_meter' && (
															<p>
																Linear Meters: {product.width / 1000}m ($
																{originalPrice.toFixed(2)}/m)
															</p>
														)}
														{productInfo?.priceType === 'matrix' && (
															<p>
																Size: {product.width}mm × {product.height}mm ($
																{originalPrice.toFixed(2)})
															</p>
														)}
														{productInfo?.priceType === 'each' && <p>Unit Price: ${originalPrice.toFixed(2)} each</p>}
													</div>
													<div>
														{product.color !== 'White' && <p>Color: {product.color}</p>}
														{product.controlType !== 'Cord' && <p>Control: {product.controlType}</p>}
														{product.installation && <p>Installation: Included</p>}
													</div>
												</div>
												{product.specialFeatures && (
													<div className='mt-2 p-2 bg-muted rounded text-sm'>
														<strong>Special Features:</strong> {product.specialFeatures}
													</div>
												)}

												{/* Add this new section */}
												{product.selectedAddOns && product.selectedAddOns.length > 0 && (
													<div className='mt-2 px-6 p-4 bg-muted rounded text-sm'>
														<strong>Optional Add-ons:</strong>
														<ul className='list-disc list-inside mt-1'>
															{product.selectedAddOns.map((addon, idx) => (
																<li key={idx}>
																	{addon.name} (+${addon.price.toFixed(2)})
																</li>
															))}
														</ul>
													</div>
												)}
											</ItemContent>
										</Item>
									)
								})}
						</ItemGroup>
					)}
				</CardContent>
			</Card>

			{(quoteData.addOns.length > 0 || quoteData.customServices.length > 0) && (
				<Card>
					<CardHeader>
						<CardTitle className='text-base'>Additional Items & Services</CardTitle>
					</CardHeader>
					<CardContent className='space-y-3'>
						<ItemGroup>
							{quoteData.addOns.map(addOn => {
								const baseTotal = calculateAddOnBaseTotal(addOn)
								const gstAmount = calculateAddOnGST(addOn, quoteData.gstEnabled, quoteData.gstRate)
								const totalWithGST = calculateAddOnTotal(addOn, quoteData.gstEnabled, quoteData.gstRate)

								let dimensions = ''
								if (addOn.unitType === 'sqm') {
									dimensions = ` (${(addOn.width || 0) / 1000}m × ${(addOn.height || 0) / 1000}m)`
								} else if (addOn.unitType === 'linear') {
									dimensions = ` (${addOn.length || 0}m)`
								}

								return (
									<Item key={addOn.id} variant='outline'>
										<ItemContent>
											<ItemTitle>{addOn.name}</ItemTitle>
											<ItemDescription>
												{addOn.quantity} × ${addOn.unitPrice.toFixed(2)} per {addOn.unitType}
												{dimensions}
												{addOn.description && <div className='mt-1'>{addOn.description}</div>}
												{quoteData.gstEnabled && (
													<div className='mt-1'>
														Base: ${baseTotal.toFixed(2)} + GST: ${gstAmount.toFixed(2)}
													</div>
												)}
											</ItemDescription>
										</ItemContent>
										<ItemActions>
											<div className='font-semibold'>${totalWithGST.toFixed(2)}</div>
										</ItemActions>
									</Item>
								)
							})}
							{quoteData.customServices.map(service => {
								const gstAmount = calculateCustomServiceGST(service, quoteData.gstEnabled, quoteData.gstRate)
								const totalWithGST = calculateCustomServiceTotal(service, quoteData.gstEnabled, quoteData.gstRate)
								return (
									<Item key={service.id} variant='outline'>
										<ItemContent>
											<ItemTitle>{service.name}</ItemTitle>
											{service.description && <ItemDescription>{service.description}</ItemDescription>}
											{quoteData.gstEnabled && gstAmount > 0 && (
												<ItemDescription>
													Base: ${service.price.toFixed(2)} + GST: ${gstAmount.toFixed(2)}
												</ItemDescription>
											)}
										</ItemContent>
										<ItemActions>
											<div className='font-semibold'>${totalWithGST.toFixed(2)}</div>
										</ItemActions>
									</Item>
								)
							})}
						</ItemGroup>
					</CardContent>
				</Card>
			)}

			<Card>
				<CardHeader>
					<CardTitle className='text-base'>Pricing Summary</CardTitle>
				</CardHeader>
				<CardContent>
					<div className='space-y-3'>
						<div className='flex justify-between'>
							<span>Subtotal (before markup & discount):</span>
							<span>${selfContainedData.pricing.subtotalBeforeMarkupAndDiscount.toFixed(2)}</span>
						</div>
						{quoteData.markupEnabled && selfContainedData.pricing.totalMarkup > 0 && (
							<div className='flex justify-between text-muted-foreground'>
								<span>
									Markup (
									{quoteData.markupType === 'percentage' ? `${quoteData.markupValue}%` : `$${quoteData.markupValue}`}
									):
								</span>
								<span>+${selfContainedData.pricing.totalMarkup.toFixed(2)}</span>
							</div>
						)}
						<div className='flex justify-between'>
							<span>Subtotal (after markup):</span>
							<span>
								$
								{(
									selfContainedData.pricing.subtotalBeforeMarkupAndDiscount + selfContainedData.pricing.totalMarkup
								).toFixed(2)}
							</span>
						</div>
						{quoteData.gstEnabled && (
							<div className='flex justify-between text-muted-foreground'>
								<span>GST ({quoteData.gstRate}%):</span>
								<span>+${selfContainedData.pricing.totalGST.toFixed(2)}</span>
							</div>
						)}
						{selfContainedData.pricing.discountAmount > 0 && (
							<div className='flex justify-between text-muted-foreground'>
								<span>
									Discount (
									{quoteData.discountType === 'percentage'
										? `${quoteData.discountValue}%`
										: `$${quoteData.discountValue}`}
									){quoteData.discountReason && ` - ${quoteData.discountReason}`}:
								</span>
								<span>-${selfContainedData.pricing.discountAmount.toFixed(2)}</span>
							</div>
						)}
						<div className='border-t pt-2'>
							<div className='flex justify-between text-xl font-bold'>
								<span>Grand Total:</span>
								<span>${selfContainedData.pricing.grandTotal.toFixed(2)}</span>
							</div>
						</div>
					</div>
				</CardContent>
			</Card>

			<div className='flex flex-col sm:flex-row justify-end gap-3'>
				{onSaveQuote && (
					<Button variant='outline' onClick={() => onSaveQuote(selfContainedData)} disabled={!canGenerateQuote}>
						<SaveIcon className='w-4 h-4 mr-2' />
						Save Quote
					</Button>
				)}
				{onGeneratePDF && (
					<Button variant='outline' onClick={() => onGeneratePDF(selfContainedData)} disabled={!canGenerateQuote}>
						<DownloadIcon className='w-4 h-4 mr-2' />
						Download PDF
					</Button>
				)}
				{onEmail && (
					<Button onClick={() => onEmail(selfContainedData)} disabled={!canGenerateQuote}>
						Email Quote
					</Button>
				)}
			</div>

			{!canGenerateQuote && quoteData.products.length > 0 && (
				<Alert>
					<Info className='h-4 w-4' />
					<AlertDescription>
						Quote actions are disabled until all pricing issues are resolved. Please return to the Product Selection
						step to fix invalid product configurations.
					</AlertDescription>
				</Alert>
			)}
		</div>
	)
}
