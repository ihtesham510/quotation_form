import type React from 'react'
import { Switch } from '@/components/ui/switch'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Field, FieldGroup, FieldLabel, FieldContent, FieldError, FieldTitle } from '@/components/ui/field'
import { InputGroup, InputGroupInput, InputGroupAddon } from '@/components/ui/input-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { CommandSelect, type CommandSelectOption } from '@/components/ui/command-select'
import { Plus, Trash2, Calculator, Edit, Save, AlertTriangle, CheckCircle } from 'lucide-react'
import type { QuoteProduct, Id } from './types'
import { controlTypes } from './data'
import { calculateProductTotal, calculateProductGST } from './calculations'
import { useCurtainQuoteContext } from './context'

export function Step2ProductSelection() {
	const { productDatabase, setQuoteData, errors, quoteData } = useCurtainQuoteContext()

	const [editingProductId, setEditingProductId] = useState<string | null>(null)
	const [tempProductName, setTempProductName] = useState<string>('')
	const [matrixValidation, setMatrixValidation] = useState<Record<string, { isValid: boolean; message: string }>>({})

	const addProduct = () => {
		const firstProduct = productDatabase.products[0]
		const defaultDimensions = getDefaultMatrixDimensions(firstProduct)

		const newProduct: QuoteProduct = {
			id: Date.now().toString(),
			productId: firstProduct._id,
			width: defaultDimensions.width || 1,
			height: defaultDimensions.height || 1,
			quantity: 1,
			color: 'White',
			controlType: 'Cord',
			installation: false,
			specialFeatures: '',
			label: `Product ${quoteData.products.length + 1}`,
			selectedAddOns: [],
		}

		setQuoteData(prev => ({
			...prev,
			products: [...prev.products, newProduct],
		}))

		if (firstProduct.priceType === 'matrix') {
			validateMatrixDimensions(newProduct.id, defaultDimensions.width || 0, defaultDimensions.height || 0, firstProduct)
		}
	}

	const getDefaultMatrixDimensions = (productInfo: any) => {
		if (productInfo?.priceType === 'matrix' && productInfo.priceMatrix && productInfo.priceMatrix.length > 0) {
			const firstMatrix = productInfo.priceMatrix[0]
			return { width: firstMatrix.width, height: firstMatrix.height }
		}
		return { width: 0, height: 0 }
	}
	const validateMatrixDimensions = (productId: string, width: number, height: number, productInfo: any): boolean => {
		if (!productInfo || productInfo.priceType !== 'matrix') {
			setMatrixValidation(prev => {
				const newValidation = { ...prev }
				delete newValidation[productId]
				return newValidation
			})
			return true
		}

		if (!productInfo.priceMatrix || productInfo.priceMatrix.length === 0) {
			setMatrixValidation(prev => ({
				...prev,
				[productId]: {
					isValid: false,
					message: 'No pricing matrix available for this product',
				},
			}))
			return false
		}

		// Find suitable matrix entries (where both dimensions are >= product dimensions)
		const suitableMatrices = productInfo.priceMatrix.filter(
			(matrix: any) => matrix.width >= width && matrix.height >= height,
		)

		if (suitableMatrices.length > 0) {
			// Sort by area to find the smallest suitable option
			suitableMatrices.sort((a: any, b: any) => a.width * a.height - b.width * b.height)
			const matchedMatrix = suitableMatrices[0]

			setMatrixValidation(prev => ({
				...prev,
				[productId]: {
					isValid: true,
					message: `Dimensions fit within ${matchedMatrix.width}mm × ${matchedMatrix.height}mm bracket: $${matchedMatrix.price.toFixed(2)}`,
				},
			}))
			return true
		} else {
			setMatrixValidation(prev => ({
				...prev,
				[productId]: {
					isValid: false,
					message: `No pricing available for ${width}mm × ${height}mm. Exceeds maximum available size.`,
				},
			}))
			return false
		}
	}
	const updateProduct = (productId: string, updates: Partial<QuoteProduct>) => {
		if (updates.productId) {
			const newProductInfo = productDatabase.products.find(p => p._id === updates.productId)
			if (newProductInfo?.priceType === 'matrix') {
				const defaultDimensions = getDefaultMatrixDimensions(newProductInfo)
				updates.width = defaultDimensions.width || 0
				updates.height = defaultDimensions.height || 0
			}
		}

		setQuoteData(prev => ({
			...prev,
			products: prev.products.map(product => (product.id === productId ? { ...product, ...updates } : product)),
		}))

		const currentProduct = quoteData.products.find(p => p.id === productId)
		if (currentProduct) {
			const productInfo = productDatabase.products.find(p => p._id === (updates.productId || currentProduct.productId))
			const newWidth = updates.width ?? currentProduct.width
			const newHeight = updates.height ?? currentProduct.height

			if (productInfo) {
				validateMatrixDimensions(productId, newWidth, newHeight, productInfo)
			}
		}
	}

	const removeProduct = (productId: string) => {
		setQuoteData(prev => ({
			...prev,
			products: prev.products.filter(product => product.id !== productId),
		}))

		setMatrixValidation(prev => {
			const newValidation = { ...prev }
			delete newValidation[productId]
			return newValidation
		})
	}

	const handleEditClick = (productId: string, currentName: string) => {
		setEditingProductId(productId)
		setTempProductName(currentName)
	}

	const handleSave = (productId: string) => {
		const trimmedName = tempProductName.trim()
		if (trimmedName) {
			updateProduct(productId, { label: trimmedName })
		}
		setEditingProductId(null)
		setTempProductName('')
	}

	const handleCancel = () => {
		setEditingProductId(null)
		setTempProductName('')
	}

	const handleNameInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		setTempProductName(e.target.value)
	}

	const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, productId: string) => {
		if (e.key === 'Enter') {
			e.preventDefault()
			handleSave(productId)
		} else if (e.key === 'Escape') {
			e.preventDefault()
			handleCancel()
		}
	}

	const categoryOptions: CommandSelectOption[] = productDatabase.categories.map(category => ({
		value: category._id,
		label: category.name,
		description: category.description,
	}))

	const getProductOptions = (categoryId: Id<'categories'>): CommandSelectOption[] => {
		return productDatabase.products
			.filter(product => product.categoryId === categoryId)
			.map(product => {
				return {
					value: product._id,
					label: product.name,
					description:
						product.priceType === 'matrix'
							? `${product.priceMatrix?.length} sizes`
							: `$${product.basePrice}/${product.priceType}`,
				}
			})
	}

	return (
		<div className='space-y-6'>
			<div className='flex justify-between items-center'>
				<h3 className='text-lg font-semibold'>Product Selection</h3>
				<Button onClick={addProduct} className='flex items-center gap-2'>
					<Plus className='w-4 h-4' />
					Add Product
				</Button>
			</div>

			{errors.products && (
				<Alert>
					<AlertDescription>{errors.products}</AlertDescription>
				</Alert>
			)}

			{quoteData.products.map((product, productIndex) => {
				const productInfo = productDatabase.products.find(p => p._id === product.productId)
				const sqm = (product.width / 1000) * (product.height / 1000)
				const baseTotal = calculateProductTotal(product, false, 0, productDatabase, quoteData)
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

				const currentProductName = product.label || productInfo?.name || `Product ${productIndex + 1}`
				const matrixStatus = matrixValidation[product.id]

				return (
					<Card key={product.id} className={`mb-4 ${matrixStatus && !matrixStatus.isValid ? 'border-red-500' : ''}`}>
						<CardHeader>
							<div className='flex justify-between items-start'>
								<div className='flex-1'>
									{editingProductId === product.id ? (
										<div className='flex items-center gap-2'>
											<Input
												value={tempProductName}
												onChange={handleNameInputChange}
												onKeyDown={e => handleKeyDown(e, product.id)}
												autoFocus
												onBlur={() => handleSave(product.id)}
												className='text-base font-bold max-w-md'
												placeholder='Enter product name...'
											/>
											<Button variant='ghost' size='sm' onClick={() => handleSave(product.id)}>
												<Save className='w-4 h-4' />
											</Button>
										</div>
									) : (
										<CardTitle className='text-base'>{currentProductName}</CardTitle>
									)}
								</div>
								<div className='flex gap-2'>
									{editingProductId !== product.id && (
										<Button variant='ghost' size='sm' onClick={() => handleEditClick(product.id, currentProductName)}>
											<Edit className='w-4 h-4' />
										</Button>
									)}
									<Button
										variant='ghost'
										size='sm'
										onClick={() => removeProduct(product.id)}
										className='text-red-600 hover:text-red-700'
									>
										<Trash2 className='w-4 h-4' />
									</Button>
								</div>
							</div>
						</CardHeader>
						<CardContent className='space-y-6'>
							{/* Product Selection Row */}
							<FieldGroup className='grid grid-cols-1 md:grid-cols-3 gap-4'>
								<Field>
									<FieldLabel>Category</FieldLabel>
									<FieldContent>
										<CommandSelect
											options={categoryOptions}
											value={productInfo?.categoryId || ''}
											onValueChange={categoryId => {
												const firstProductInCategory = productDatabase.products.find(p => p.categoryId === categoryId)
												if (firstProductInCategory) {
													updateProduct(product.id, {
														productId: firstProductInCategory._id,
													})
												}
											}}
											placeholder='Select category...'
											searchPlaceholder='Search categories...'
											emptyMessage='No category found.'
										/>
									</FieldContent>
								</Field>

								<Field>
									<FieldLabel>Product</FieldLabel>
									<FieldContent>
										<CommandSelect
											options={getProductOptions(productInfo?.categoryId || productDatabase.categories[0]._id)}
											value={product.productId}
											onValueChange={productId => {
												updateProduct(product.id, {
													productId: productId as Id<'products'>,
												})
											}}
											placeholder='Select product...'
											searchPlaceholder='Search products...'
											emptyMessage='No product found.'
										/>
									</FieldContent>
								</Field>

								<Field>
									<FieldLabel>Quantity</FieldLabel>
									<FieldContent>
										<Input
											type='number'
											min='1'
											value={product.quantity}
											onChange={e =>
												updateProduct(product.id, {
													quantity: Number.parseInt(e.target.value) || 1,
												})
											}
										/>
									</FieldContent>
								</Field>
							</FieldGroup>

							{/* Dimensions Section */}
							{(productInfo?.priceType === 'sqm' || productInfo?.priceType === 'matrix') && (
								<div className='space-y-4'>
									<FieldGroup className='grid grid-cols-1 md:grid-cols-4 gap-4'>
										<Field data-invalid={!!errors[`product${productIndex}Width`]}>
											<FieldLabel>Width</FieldLabel>
											<FieldContent>
												<Input
													type='number'
													step='0.01'
													min='0.001'
													value={product.width}
													onChange={e => {
														updateProduct(product.id, {
															width: Number(e.target.value),
														})
													}}
													aria-invalid={!!errors[`product${productIndex}Width`]}
												/>
												<FieldError
													errors={
														errors[`product${productIndex}Width`]
															? [{ message: errors[`product${productIndex}Width`] }]
															: undefined
													}
												/>
											</FieldContent>
										</Field>

										<Field data-invalid={!!errors[`product${productIndex}Height`]}>
											<FieldLabel>Height</FieldLabel>
											<FieldContent>
												<Input
													type='number'
													step='0.01'
													min='0.01'
													value={product.height}
													onChange={e => {
														updateProduct(product.id, {
															height: Number.parseFloat(e.target.value),
														})
													}}
													aria-invalid={!!errors[`product${productIndex}Height`]}
												/>
												<FieldError
													errors={
														errors[`product${productIndex}Height`]
															? [{ message: errors[`product${productIndex}Height`] }]
															: undefined
													}
												/>
											</FieldContent>
										</Field>

										{productInfo?.priceType === 'sqm' && (
											<Field>
												<FieldLabel>Area</FieldLabel>
												<FieldContent>
													<InputGroup>
														<InputGroupAddon align='inline-start'>
															<Calculator />
														</InputGroupAddon>
														<InputGroupInput readOnly value={`${sqm.toFixed(2)} sqm`} />
													</InputGroup>
												</FieldContent>
											</Field>
										)}
									</FieldGroup>

									{/* Matrix Pricing Validation */}
									{productInfo?.priceType === 'matrix' && matrixStatus && (
										<Alert variant={matrixStatus.isValid ? 'default' : 'destructive'}>
											{matrixStatus.isValid ? (
												<CheckCircle className='h-4 w-4' />
											) : (
												<AlertTriangle className='h-4 w-4' />
											)}
											<AlertDescription>{matrixStatus.message}</AlertDescription>
										</Alert>
									)}
								</div>
							)}

							{/* Linear Meter Dimensions Section */}
							{productInfo?.priceType === 'linear_meter' && (
								<div className='space-y-4'>
									<FieldGroup className='grid grid-cols-1 md:grid-cols-3 gap-4'>
										<Field data-invalid={!!errors[`product${productIndex}Width`]}>
											<FieldLabel>Linear Meters (mm)</FieldLabel>
											<FieldContent>
												<Input
													type='number'
													step='0.01'
													min='0.001'
													value={product.width}
													onChange={e => {
														updateProduct(product.id, {
															width: Number.parseFloat(e.target.value),
														})
													}}
													aria-invalid={!!errors[`product${productIndex}Width`]}
												/>
												<FieldError
													errors={
														errors[`product${productIndex}Width`]
															? [{ message: errors[`product${productIndex}Width`] }]
															: undefined
													}
												/>
											</FieldContent>
										</Field>

										<Field>
											<FieldLabel>Total Length</FieldLabel>
											<FieldContent>
												<InputGroup>
													<InputGroupAddon align='inline-start'>
														<Calculator />
													</InputGroupAddon>
													<InputGroupInput readOnly value={product.width.toString()} />
												</InputGroup>
											</FieldContent>
										</Field>
									</FieldGroup>

									<Alert>
										<AlertDescription>
											<strong>Linear Meter Pricing:</strong> This product is priced per linear meter. Enter the total
											length required.
										</AlertDescription>
									</Alert>
								</div>
							)}

							{/* Per Unit Pricing Info */}
							{productInfo?.priceType === 'each' && (
								<Alert>
									<AlertDescription>
										<strong>Per Unit Pricing:</strong> This product is priced per unit. Dimensions are not required.
									</AlertDescription>
								</Alert>
							)}

							{/* Optional Add-ons Section - FIXED VERSION */}
							{productInfo?.addOns && productInfo.addOns.some(addon => !addon.hide) && (
								<FieldGroup className='space-y-3'>
									<FieldTitle className='text-base font-semibold'>Optional Add-ons</FieldTitle>
									<div className='space-y-2 border rounded-md p-4 bg-muted/30'>
										{productInfo.addOns
											.filter(addon => !addon.required)
											.map(addon => {
												const currentProduct = quoteData.products.find(p => p.id === product.id)
												const selectedAddon = currentProduct?.selectedAddOns?.find(a => a.name === addon.name)
												const isSelected = !!selectedAddon
												let displayPrice = addon.price
												if (selectedAddon) {
													displayPrice = selectedAddon.price
												} else if (addon.dependencies && addon.dependencies.length > 0) {
													// Filter dependencies that can accommodate the product dimensions
													const suitableDeps = addon.dependencies.filter(dep => {
														if (dep.width === 0 && dep.height === 0) return true
														if (dep.width === 0 && dep.height !== 0) return dep.height >= product.height
														if (dep.height === 0 && dep.width !== 0) return dep.width >= product.width
														return dep.width >= product.width && dep.height >= product.height
													})

													if (suitableDeps.length > 0) {
														suitableDeps.sort((a, b) => {
															const aArea = (a.width || Infinity) * (a.height || Infinity)
															const bArea = (b.width || Infinity) * (b.height || Infinity)
															return aArea - bArea
														})
														displayPrice = suitableDeps[0].price
													}
												}
												const priceDisplay =
													addon.priceType === 'percentage'
														? `+${displayPrice}%`
														: addon.priceType === 'multiplyer'
															? `×${displayPrice}`
															: `+$${displayPrice.toFixed(2)}`

												return (
													<Field
														key={addon.name}
														orientation='horizontal'
														className='p-3 rounded-md hover:bg-background transition-colors'
													>
														<FieldContent className='flex-1 mr-4'>
															<FieldLabel
																htmlFor={`addon-${product.id}-${addon.name}`}
																className='cursor-pointer font-medium'
															>
																{addon.name}
															</FieldLabel>
															{addon.description && (
																<p className='text-sm text-muted-foreground mt-1'>{addon.description}</p>
															)}
															<p className='text-sm font-semibold text-primary mt-1'>{priceDisplay}</p>
														</FieldContent>
														<Switch
															id={`addon-${product.id}-${addon.name}`}
															checked={isSelected}
															onCheckedChange={checked => {
																setQuoteData(prev => ({
																	...prev,
																	products: prev.products.map(p => {
																		if (p.id === product.id) {
																			const currentSelected = p.selectedAddOns || []

																			if (checked) {
																				// Adding the add-on
																				let calculatedPrice = addon.price
																				if (addon.dependencies && addon.dependencies.length > 0) {
																					// Filter dependencies that can accommodate the product dimensions
																					const suitableDeps = addon.dependencies.filter(dep => {
																						if (dep.width === 0 && dep.height === 0) {
																							return true
																						}
																						if (dep.width === 0 && dep.height !== 0) {
																							return dep.height >= product.height
																						}
																						if (dep.height === 0 && dep.width !== 0) {
																							return dep.width >= product.width
																						}
																						return dep.width >= product.width && dep.height >= product.height
																					})

																					if (suitableDeps.length > 0) {
																						suitableDeps.sort((a, b) => {
																							const aArea = (a.width || Infinity) * (a.height || Infinity)
																							const bArea = (b.width || Infinity) * (b.height || Infinity)
																							return aArea - bArea
																						})
																						calculatedPrice = suitableDeps[0].price
																					}
																				}

																				return {
																					...p,
																					selectedAddOns: [
																						...currentSelected,
																						{
																							name: addon.name,
																							price: calculatedPrice,
																						},
																					],
																				}
																			} else {
																				return {
																					...p,
																					selectedAddOns: currentSelected.filter(a => a.name !== addon.name),
																				}
																			}
																		}
																		return p
																	}),
																}))
															}}
														/>
													</Field>
												)
											})}
									</div>
								</FieldGroup>
							)}

							<FieldGroup className='grid grid-cols-1 md:grid-cols-2 gap-4'>
								<Field>
									<FieldLabel>Color/Finish</FieldLabel>
									<FieldContent>
										<Input value={product.color} onChange={e => updateProduct(product.id, { color: e.target.value })} />
									</FieldContent>
								</Field>

								<Field>
									<FieldLabel>Control Type</FieldLabel>
									<FieldContent>
										<Select
											value={product.controlType}
											onValueChange={value => updateProduct(product.id, { controlType: value })}
										>
											<SelectTrigger>
												<SelectValue />
											</SelectTrigger>
											<SelectContent>
												{controlTypes.map(type => (
													<SelectItem key={type} value={type}>
														{type}
													</SelectItem>
												))}
											</SelectContent>
										</Select>
									</FieldContent>
								</Field>
							</FieldGroup>

							{/* Notes */}
							<Field>
								<FieldLabel htmlFor={`notes-${product.id}`}>Notes</FieldLabel>
								<FieldContent>
									<Textarea
										id={`notes-${product.id}`}
										value={product.specialFeatures}
										onChange={e =>
											updateProduct(product.id, {
												specialFeatures: e.target.value,
											})
										}
										placeholder='Any special requirements or notes...'
									/>
								</FieldContent>
							</Field>

							{/* Installation Checkbox */}
							<Field orientation='horizontal'>
								<Checkbox
									id={`installation-${product.id}`}
									checked={product.installation}
									onCheckedChange={checked =>
										updateProduct(product.id, {
											installation: checked as boolean,
										})
									}
								/>
								<FieldLabel htmlFor={`installation-${product.id}`}>Requires Installation</FieldLabel>
							</Field>

							{productInfo?.specialConditions && (
								<Alert>
									<AlertDescription>
										<strong>Note:</strong> {productInfo.specialConditions}
									</AlertDescription>
								</Alert>
							)}

							{/* Pricing Summary */}
							<div className='flex justify-between items-center pt-4 border-t'>
								<div className='text-sm text-muted-foreground'>
									{productInfo?.priceType === 'sqm' && productInfo.minimumQty > sqm && (
										<span>Minimum {productInfo.minimumQty} sqm applies</span>
									)}
									{productInfo?.priceType === 'each' && productInfo.minimumQty > product.quantity && (
										<span>Minimum {productInfo.minimumQty} units required</span>
									)}
									{productInfo?.priceType === 'linear_meter' && productInfo.minimumQty > product.width && (
										<span>Minimum {productInfo.minimumQty} linear meters applies</span>
									)}
									{productInfo?.priceType === 'matrix' && matrixStatus && !matrixStatus.isValid && (
										<span className='text-red-500'>Invalid dimensions - no pricing available</span>
									)}
								</div>

								<div className='text-right'>
									<div className='text-lg font-semibold'>${totalWithGST.toFixed(2)}</div>
									{quoteData.gstEnabled && (
										<div className='text-sm text-muted-foreground'>
											Base: ${baseTotal.toFixed(2)} + GST: ${gstAmount.toFixed(2)}
										</div>
									)}
								</div>
							</div>
						</CardContent>
					</Card>
				)
			})}

			{quoteData.products.length === 0 && (
				<div className='text-center py-8 text-muted-foreground'>
					<p>No products added to this quote yet.</p>
					<Button onClick={addProduct} variant='outline' className='mt-4'>
						<Plus className='w-4 h-4 mr-2' />
						Add Your First Product
					</Button>
				</div>
			)}
		</div>
	)
}
