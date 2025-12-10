import { useForm, useFieldArray, type Control } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import { Form, FormControl, FormField, FormLabel, FormMessage } from '@/components/ui/form'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Checkbox } from '@/components/ui/checkbox'
import { productSchema, type ProductFormValues } from './schemas'
import type { Product, Category } from './types'
import { Check, ChevronsUpDown, Plus, Trash2, Info, ArrowLeft } from 'lucide-react'
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'
import type { Id } from 'convex/_generated/dataModel'
import { toast } from 'sonner'
import { useEffect } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { FieldSet, FieldLegend, FieldDescription, FieldGroup, Field, FieldContent } from '@/components/ui/field'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Item, ItemContent, ItemTitle } from '@/components/ui/item'

interface ProductFormPageProps {
	onSave: (data: ProductFormValues) => void
	categories: Category[]
	defaultValues?: Product
}

function DependenciesSection({ addOnIndex, control }: { addOnIndex: number; control: Control<ProductFormValues> }) {
	const { fields, append, remove } = useFieldArray({
		control,
		name: `addOns.${addOnIndex}.dependencies`,
	})

	const addDependency = () => {
		append({
			height: 0,
			width: 0,
			price: 0,
		})
	}

	return (
		<FieldGroup>
			<div className='flex justify-between items-center'>
				<div>
					<h6 className='text-sm font-medium'>Price Dependencies</h6>
					<FieldDescription>Configure dimension-based pricing</FieldDescription>
				</div>
				<Button type='button' variant='outline' size='sm' onClick={addDependency}>
					<Plus className='w-3 h-3 mr-1' />
					Add Rule
				</Button>
			</div>

			{fields.length > 0 && (
				<div className='space-y-3'>
					{fields.map((field, depIndex) => (
						<Item key={field.id} variant='outline' size='sm'>
							<ItemContent>
								<div className='flex justify-between items-center w-full mb-2'>
									<ItemTitle className='text-xs'>Rule #{depIndex + 1}</ItemTitle>
									<Button
										type='button'
										variant='ghost'
										size='sm'
										onClick={() => remove(depIndex)}
										className='h-6 w-6 p-0 text-destructive'
									>
										<Trash2 className='w-3 h-3' />
									</Button>
								</div>
								<FieldGroup className='grid grid-cols-2 gap-3'>
									<FormField
										control={control}
										name={`addOns.${addOnIndex}.dependencies.${depIndex}.width`}
										render={({ field }) => (
											<Field>
												<FieldContent>
													<FormLabel className='text-xs'>Min Width</FormLabel>
													<InputGroup>
														<InputGroupInput
															type='number'
															step='0.01'
															placeholder='Optional'
															{...field}
															value={field.value ?? ''}
															onChange={e =>
																field.onChange(e.target.value ? Number.parseFloat(e.target.value) : undefined)
															}
														/>
													</InputGroup>
													<FormMessage />
												</FieldContent>
											</Field>
										)}
									/>

									<FormField
										control={control}
										name={`addOns.${addOnIndex}.dependencies.${depIndex}.height`}
										render={({ field }) => (
											<Field>
												<FieldContent>
													<FormLabel className='text-xs'>Min Height</FormLabel>
													<InputGroup>
														<InputGroupInput
															type='number'
															step='0.01'
															placeholder='Optional'
															{...field}
															value={field.value ?? ''}
															onChange={e =>
																field.onChange(e.target.value ? Number.parseFloat(e.target.value) : undefined)
															}
														/>
													</InputGroup>
													<FormMessage />
												</FieldContent>
											</Field>
										)}
									/>
								</FieldGroup>

								<FormField
									control={control}
									name={`addOns.${addOnIndex}.dependencies.${depIndex}.price`}
									render={({ field }) => (
										<Field>
											<FieldContent>
												<FormLabel className='text-xs'>Price for this range</FormLabel>
												<InputGroup>
													<InputGroupAddon>
														<span className='text-sm'>$</span>
													</InputGroupAddon>
													<InputGroupInput
														type='number'
														step='0.01'
														min='0'
														placeholder='0.00'
														{...field}
														onChange={e => field.onChange(Number.parseFloat(e.target.value) || 0)}
													/>
												</InputGroup>
												<FormMessage />
											</FieldContent>
										</Field>
									)}
								/>
							</ItemContent>
						</Item>
					))}
				</div>
			)}
		</FieldGroup>
	)
}

export function ProductFormPage({ onSave, categories, defaultValues }: ProductFormPageProps) {
	const navigate = useNavigate()
	const isEditing = !!defaultValues

	const form = useForm<ProductFormValues>({
		resolver: zodResolver(productSchema),
		defaultValues: {
			categoryId: defaultValues?.categoryId || ('' as Id<'categories'>),
			name: defaultValues?.name || '',
			priceType: defaultValues?.priceType || 'each',
			basePrice: defaultValues?.basePrice || 0.01,
			minimumQty: defaultValues?.minimumQty || 1,
			leadTime: defaultValues?.leadTime || '',
			specialConditions: defaultValues?.specialConditions || '',
			priceMatrix: defaultValues?.priceMatrix || [],
			addOns: defaultValues?.addOns || [],
		},
	})

	const {
		fields: matrixFields,
		append: appendMatrix,
		remove: removeMatrix,
		insert: insertMatrix,
	} = useFieldArray({
		control: form.control,
		name: 'priceMatrix',
	})

	const {
		fields: addOnFields,
		append: appendAddOn,
		remove: removeAddOn,
	} = useFieldArray({
		control: form.control,
		name: 'addOns',
	})

	const watchedPriceType = form.watch('priceType')

	const validatePriceMatrix = (data: ProductFormValues) => {
		if (data.priceType !== 'matrix') return true

		const { priceMatrix } = data
		if (!priceMatrix || priceMatrix.length === 0) {
			form.setError('priceMatrix', {
				type: 'manual',
				message: 'At least one price matrix entry is required for matrix pricing',
			})
			return false
		}
		const duplicates = new Set()
		for (let i = 0; i < priceMatrix.length; i++) {
			const entry = priceMatrix[i]
			const key = `${entry.width}-${entry.height}`

			if (duplicates.has(key)) {
				form.setError(`priceMatrix.${i}`, {
					type: 'manual',
					message: 'Duplicate dimensions detected',
				})
				return false
			}
			duplicates.add(key)
			if (entry.width <= 0 || entry.height <= 0 || entry.price <= 0) {
				form.setError(`priceMatrix.${i}`, {
					type: 'manual',
					message: 'Width, height, and price must be greater than 0',
				})
				return false
			}
		}

		return true
	}

	const handleSave = async (data: ProductFormValues) => {
		if (data.addOns) {
			data.addOns = data.addOns.map(addon => ({
				...addon,
				price: addon.dependencies && addon.dependencies.length > 0 ? 0 : addon.price,
			}))
		}
		try {
			form.clearErrors()
			if (data.priceType !== 'matrix') {
				data.priceMatrix = []
			} else {
				if (!validatePriceMatrix(data)) {
					return
				}
			}

			onSave(data)
			form.reset()
			navigate({ to: '/dashboard/curtains_quotation/products' })
			toast.success(isEditing ? 'Product updated successfully' : 'Product created successfully')
		} catch (error) {
			console.error('Form submission error:', error)
			toast.error('Failed to save product. Please try again.')
		}
	}

	const addMatrixEntry = () => {
		appendMatrix({ width: 0, height: 0, price: 0 })
	}

	const removeMatrixEntry = (index: number) => {
		removeMatrix(index)
		form.clearErrors(`priceMatrix.${index}`)
	}

	const addMatrixEntryBelow = (index: number) => {
		insertMatrix(index + 1, { width: 0, height: 0, price: 0 })
	}

	const addAddOnEntry = () => {
		appendAddOn({
			name: '',
			description: '',
			price: 0,
			priceType: 'fixed',
			required: false,
			dependencies: [],
			defaultSelected: false,
			hide: false,
		})
	}

	const removeAddOnEntry = (index: number) => {
		removeAddOn(index)
		form.clearErrors(`addOns.${index}`)
	}

	useEffect(() => {
		if (watchedPriceType !== 'matrix' && matrixFields.length > 0) {
			for (let i = matrixFields.length - 1; i >= 0; i--) {
				removeMatrix(i)
			}
		}
	}, [watchedPriceType, matrixFields.length, removeMatrix])

	return (
		<div className='container max-w-4xl mx-auto py-8 px-4'>
			<div className='mb-6'>
				<Button
					variant='ghost'
					onClick={() => navigate({ to: '/dashboard/curtains_quotation/products' })}
					className='mb-4'
				>
					<ArrowLeft className='w-4 h-4 mr-2' />
					Back to Products
				</Button>
				<h1 className='text-3xl font-bold'>{isEditing ? 'Edit Product' : 'Add Product'}</h1>
				<p className='text-muted-foreground mt-2'>
					{isEditing ? 'Update the product details below.' : 'Create a new product in your catalog.'}
				</p>
			</div>

			<Form {...form}>
				<form onSubmit={form.handleSubmit(handleSave)} className='space-y-8'>
					<FieldSet>
						<FieldLegend>Basic Information</FieldLegend>
						<FieldDescription>Enter the basic details for this product.</FieldDescription>
						<FieldGroup>
							<FormField
								control={form.control}
								name='name'
								render={({ field }) => (
									<Field>
										<FieldContent>
											<FormLabel htmlFor='name'>Product Name</FormLabel>
											<InputGroup>
												<InputGroupInput id='name' placeholder='Enter product name' {...field} />
											</InputGroup>
											<FormMessage />
										</FieldContent>
									</Field>
								)}
							/>

							<FormField
								control={form.control}
								name='categoryId'
								render={({ field }) => (
									<Field>
										<FieldContent>
											<FormLabel htmlFor='category'>Category</FormLabel>
											<Popover>
												<PopoverTrigger asChild>
													<FormControl>
														<Button
															variant='outline'
															role='combobox'
															className={cn('w-full justify-between', !field.value && 'text-muted-foreground')}
														>
															{field.value
																? categories.find(category => category._id === field.value)?.name
																: 'Select category'}
															<ChevronsUpDown className='ml-2 h-4 w-4 shrink-0 opacity-50' />
														</Button>
													</FormControl>
												</PopoverTrigger>
												<PopoverContent className='w-[calc(100vw-3rem)] sm:w-full p-0' align='start'>
													<Command>
														<CommandInput placeholder='Search categories...' />
														<CommandList>
															<CommandEmpty>No category found.</CommandEmpty>
															<CommandGroup>
																{categories.map(category => (
																	<CommandItem
																		value={category.name}
																		key={category._id}
																		onSelect={() => {
																			field.onChange(category._id)
																		}}
																	>
																		<Check
																			className={cn(
																				'mr-2 h-4 w-4',
																				category._id === field.value ? 'opacity-100' : 'opacity-0',
																			)}
																		/>
																		<div className='flex flex-col'>
																			<span className='font-medium'>{category.name}</span>
																			<span className='text-sm text-muted-foreground'>{category.description}</span>
																		</div>
																	</CommandItem>
																))}
															</CommandGroup>
														</CommandList>
													</Command>
												</PopoverContent>
											</Popover>
											<FormMessage />
										</FieldContent>
									</Field>
								)}
							/>
						</FieldGroup>
					</FieldSet>

					<FieldSet>
						<FieldLegend>Pricing Configuration</FieldLegend>
						<FieldDescription>
							Configure how this product is priced. Select a price type and set the base price.
						</FieldDescription>
						<FieldGroup>
							<div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
								<FormField
									control={form.control}
									name='priceType'
									render={({ field }) => (
										<Field>
											<FieldContent>
												<FormLabel htmlFor='priceType'>Price Type</FormLabel>
												<Select onValueChange={field.onChange} value={field.value}>
													<FormControl>
														<SelectTrigger id='priceType'>
															<SelectValue />
														</SelectTrigger>
													</FormControl>
													<SelectContent>
														<SelectItem value='each'>Per Each</SelectItem>
														<SelectItem value='sqm'>Per SQM</SelectItem>
														<SelectItem value='linear_meter'>Per Linear Meter</SelectItem>
														<SelectItem value='matrix'>Custom Sizings</SelectItem>
													</SelectContent>
												</Select>
												<FormMessage />
											</FieldContent>
										</Field>
									)}
								/>

								{watchedPriceType !== 'matrix' && (
									<FormField
										control={form.control}
										name='basePrice'
										render={({ field }) => (
											<Field>
												<FieldContent>
													<FormLabel htmlFor='basePrice'>Base Price</FormLabel>
													<InputGroup>
														<InputGroupAddon>
															<span className='text-sm'>$</span>
														</InputGroupAddon>
														<InputGroupInput
															id='basePrice'
															type='number'
															step='0.01'
															min='0'
															placeholder='0.00'
															{...field}
															onChange={e => field.onChange(Number.parseFloat(e.target.value) || 0)}
														/>
													</InputGroup>
													<FormMessage />
												</FieldContent>
											</Field>
										)}
									/>
								)}
							</div>

							<Alert>
								<Info className='h-4 w-4' />
								<AlertDescription>
									{watchedPriceType === 'each' && 'Product will be priced per unit. No dimensions required.'}
									{watchedPriceType === 'sqm' && 'Product will be priced per square meter. Dimensions required.'}
									{watchedPriceType === 'linear_meter' &&
										'Product will be priced per linear meter. Linear measurement required.'}
									{watchedPriceType === 'matrix' &&
										'Product will use dimension-specific pricing. Configure the price matrix below.'}
								</AlertDescription>
							</Alert>
						</FieldGroup>
					</FieldSet>

					{watchedPriceType === 'matrix' && (
						<FieldSet>
							<FieldLegend>Price Matrix</FieldLegend>
							<FieldDescription>Configure specific prices for different dimensions.</FieldDescription>
							<FieldGroup>
								<div className='flex justify-between items-center'>
									<div>
										<h4 className='text-sm font-medium'>Price Matrix</h4>
										<p className='text-sm text-muted-foreground'>Configure specific prices for different dimensions</p>
									</div>
									<Button type='button' variant='outline' size='sm' onClick={addMatrixEntry}>
										<Plus className='w-4 h-4 mr-2' />
										Add Size
									</Button>
								</div>

								{form.formState.errors.priceMatrix && (
									<Alert variant='destructive'>
										<AlertDescription>{form.formState.errors.priceMatrix.message}</AlertDescription>
									</Alert>
								)}

								{matrixFields.length === 0 && (
									<Alert>
										<AlertDescription>
											No price matrix entries configured. Add at least one size/price combination.
										</AlertDescription>
									</Alert>
								)}

								<div className='space-y-3'>
									{matrixFields.map((field, index) => (
										<Item key={field.id} variant='outline'>
											<ItemContent>
												<div className='grid grid-cols-4 gap-3 w-full'>
													<FormField
														control={form.control}
														name={`priceMatrix.${index}.width`}
														render={({ field }) => (
															<Field>
																<FieldContent>
																	<FormLabel className='text-xs'>Width (m)</FormLabel>
																	<InputGroup>
																		<InputGroupInput
																			type='number'
																			step='0.01'
																			min='0'
																			placeholder='0.00'
																			{...field}
																			onChange={e => field.onChange(Number.parseFloat(e.target.value) || 0)}
																		/>
																	</InputGroup>
																	<FormMessage />
																</FieldContent>
															</Field>
														)}
													/>
													<FormField
														control={form.control}
														name={`priceMatrix.${index}.height`}
														render={({ field }) => (
															<Field>
																<FieldContent>
																	<FormLabel className='text-xs'>Height (m)</FormLabel>
																	<InputGroup>
																		<InputGroupInput
																			type='number'
																			step='0.01'
																			min='0'
																			placeholder='0.00'
																			{...field}
																			onChange={e => field.onChange(Number.parseFloat(e.target.value) || 0)}
																		/>
																	</InputGroup>
																	<FormMessage />
																</FieldContent>
															</Field>
														)}
													/>
													<FormField
														control={form.control}
														name={`priceMatrix.${index}.price`}
														render={({ field }) => (
															<Field>
																<FieldContent>
																	<FormLabel className='text-xs'>Price ($)</FormLabel>
																	<InputGroup>
																		<InputGroupAddon>
																			<span className='text-sm'>$</span>
																		</InputGroupAddon>
																		<InputGroupInput
																			type='number'
																			step='0.01'
																			min='0'
																			placeholder='0.00'
																			{...field}
																			onChange={e => field.onChange(Number.parseFloat(e.target.value) || 0)}
																		/>
																	</InputGroup>
																	<FormMessage />
																</FieldContent>
															</Field>
														)}
													/>
													<div className='flex items-end pb-1 gap-1'>
														<Button
															type='button'
															variant='ghost'
															size='sm'
															onClick={() => addMatrixEntryBelow(index)}
															className='text-primary hover:text-primary'
															title='Add below'
														>
															<Plus className='w-4 h-4' />
														</Button>
														<Button
															type='button'
															variant='ghost'
															size='sm'
															onClick={() => removeMatrixEntry(index)}
															className='text-destructive hover:text-destructive'
															title='Delete'
														>
															<Trash2 className='w-4 h-4' />
														</Button>
													</div>
												</div>
											</ItemContent>
										</Item>
									))}
								</div>
							</FieldGroup>
						</FieldSet>
					)}

					<FieldSet>
						<FieldLegend>Product Add-ons</FieldLegend>
						<FieldDescription>Configure optional or required accessories for this product.</FieldDescription>
						<FieldGroup>
							<div className='flex justify-between items-center'>
								<div>
									<h4 className='text-sm font-medium'>Product Add-ons</h4>
									<p className='text-sm text-muted-foreground'>Configure optional or required accessories</p>
								</div>
								<Button type='button' variant='outline' size='sm' onClick={addAddOnEntry}>
									<Plus className='w-4 h-4 mr-2' />
									Add Add-on
								</Button>
							</div>

							{addOnFields.length === 0 && (
								<Alert>
									<AlertDescription>
										No add-ons configured. Add optional accessories or required items for this product.
									</AlertDescription>
								</Alert>
							)}

							<div className='space-y-4'>
								{addOnFields.map((field, index) => (
									<Item key={field.id} variant='outline'>
										<ItemContent>
											<div className='flex justify-between items-start w-full mb-4'>
												<ItemTitle>Add-on #{index + 1}</ItemTitle>
												<Button
													type='button'
													variant='ghost'
													size='sm'
													onClick={() => removeAddOnEntry(index)}
													className='text-destructive hover:text-destructive'
												>
													<Trash2 className='w-4 h-4' />
												</Button>
											</div>

											<FieldGroup className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
												<FormField
													control={form.control}
													name={`addOns.${index}.name`}
													render={({ field }) => (
														<Field>
															<FieldContent>
																<FormLabel className='text-xs'>Name</FormLabel>
																<InputGroup>
																	<InputGroupInput placeholder='e.g., Motorized System' {...field} />
																</InputGroup>
																<FormMessage />
															</FieldContent>
														</Field>
													)}
												/>

												<FormField
													control={form.control}
													name={`addOns.${index}.priceType`}
													render={({ field }) => (
														<Field>
															<FieldContent>
																<FormLabel className='text-xs'>Price Type</FormLabel>
																<Select onValueChange={field.onChange} value={field.value}>
																	<FormControl>
																		<SelectTrigger>
																			<SelectValue />
																		</SelectTrigger>
																	</FormControl>
																	<SelectContent>
																		<SelectItem value='fixed'>Fixed Price</SelectItem>
																		<SelectItem value='multiplier'>Multiplier</SelectItem>
																		<SelectItem value='percentage'>Percentage</SelectItem>
																	</SelectContent>
																</Select>
																<FormMessage />
															</FieldContent>
														</Field>
													)}
												/>
											</FieldGroup>

											<FormField
												control={form.control}
												name={`addOns.${index}.description`}
												render={({ field }) => (
													<Field>
														<FieldContent>
															<FormLabel className='text-xs'>Description</FormLabel>
															<Textarea
																placeholder='Describe this add-on'
																className='min-h-[60px] resize-none'
																{...field}
															/>
															<FormMessage />
														</FieldContent>
													</Field>
												)}
											/>
											<Alert variant='warn'>
												<Info className='h-4 w-4' />
												<AlertDescription>
													If you want the price to apply overall then don't define any dependencies / rule.
												</AlertDescription>
											</Alert>

											<DependenciesSection addOnIndex={index} control={form.control} />

											{(!form.watch(`addOns.${index}.dependencies`) ||
												form.watch(`addOns.${index}.dependencies`)?.length === 0) && (
												<FormField
													control={form.control}
													name={`addOns.${index}.price`}
													render={({ field }) => (
														<Field>
															<FieldContent>
																<FormLabel className='text-xs'>Price</FormLabel>
																<InputGroup>
																	<InputGroupAddon>
																		<span className='text-sm'>$</span>
																	</InputGroupAddon>
																	<InputGroupInput
																		type='number'
																		step='0.01'
																		min='0'
																		placeholder='0.00'
																		{...field}
																		onChange={e => field.onChange(Number.parseFloat(e.target.value) || 0)}
																	/>
																</InputGroup>
																<FormMessage />
															</FieldContent>
														</Field>
													)}
												/>
											)}

											<div className='flex gap-4'>
												<FormField
													control={form.control}
													name={`addOns.${index}.required`}
													render={({ field }) => (
														<Field orientation='horizontal'>
															<FormControl>
																<Checkbox checked={field.value} onCheckedChange={field.onChange} />
															</FormControl>
															<FormLabel className='text-xs font-normal cursor-pointer'>Required</FormLabel>
														</Field>
													)}
												/>
												<FormField
													control={form.control}
													name={`addOns.${index}.defaultSelected`}
													render={({ field }) => (
														<Field orientation='horizontal'>
															<FormControl>
																<Checkbox checked={field.value} onCheckedChange={field.onChange} />
															</FormControl>
															<FormLabel className='text-xs font-normal cursor-pointer'>Default Selected</FormLabel>
														</Field>
													)}
												/>
												<FormField
													control={form.control}
													name={`addOns.${index}.hide`}
													render={({ field }) => (
														<Field orientation='horizontal'>
															<FormControl>
																<Checkbox checked={field.value} onCheckedChange={field.onChange} />
															</FormControl>
															<FormLabel className='text-xs font-normal cursor-pointer'>Hide</FormLabel>
														</Field>
													)}
												/>
											</div>
										</ItemContent>
									</Item>
								))}
							</div>
						</FieldGroup>
					</FieldSet>

					<FieldSet>
						<FieldLegend>Additional Details</FieldLegend>
						<FieldDescription>Set minimum quantity, lead time, and special conditions.</FieldDescription>
						<FieldGroup>
							<div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
								<FormField
									control={form.control}
									name='minimumQty'
									render={({ field }) => (
										<Field>
											<FieldContent>
												<FormLabel htmlFor='minimumQty'>
													Minimum Quantity
													{watchedPriceType === 'sqm' && ' (sqm)'}
													{watchedPriceType === 'linear_meter' && ' (meters)'}
													{watchedPriceType === 'each' && ' (units)'}
												</FormLabel>
												<InputGroup>
													<InputGroupInput
														id='minimumQty'
														type='number'
														min='1'
														step={watchedPriceType === 'each' ? '1' : '0.01'}
														placeholder='1'
														{...field}
														onChange={e => field.onChange(Number.parseFloat(e.target.value) || 1)}
													/>
												</InputGroup>
												<FormMessage />
											</FieldContent>
										</Field>
									)}
								/>
								<FormField
									control={form.control}
									name='leadTime'
									render={({ field }) => (
										<Field>
											<FieldContent>
												<FormLabel htmlFor='leadTime'>Lead Time</FormLabel>
												<InputGroup>
													<InputGroupInput id='leadTime' placeholder='e.g., 2-3 weeks' {...field} />
												</InputGroup>
												<FormMessage />
											</FieldContent>
										</Field>
									)}
								/>
							</div>

							<FormField
								control={form.control}
								name='specialConditions'
								render={({ field }) => (
									<Field>
										<FieldContent>
											<FormLabel htmlFor='specialConditions'>Special Conditions</FormLabel>
											<Textarea
												id='specialConditions'
												placeholder='Enter any special conditions or notes'
												className='min-h-[100px] resize-none'
												{...field}
											/>
											<FormMessage />
										</FieldContent>
									</Field>
								)}
							/>
						</FieldGroup>
					</FieldSet>

					<div className='flex gap-4 pt-6 border-t'>
						<Button
							type='button'
							variant='outline'
							onClick={() => navigate({ to: '/dashboard/curtains_quotation/products' })}
							className='flex-1'
						>
							Cancel
						</Button>
						<Button type='submit' disabled={form.formState.isSubmitting} className='flex-1'>
							{form.formState.isSubmitting
								? isEditing
									? 'Updating...'
									: 'Creating...'
								: isEditing
									? 'Update Product'
									: 'Create Product'}
						</Button>
					</div>
				</form>
			</Form>
		</div>
	)
}
