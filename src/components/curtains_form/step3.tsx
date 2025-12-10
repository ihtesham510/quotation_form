import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Field, FieldGroup, FieldLabel, FieldContent } from '@/components/ui/field'
import { InputGroup, InputGroupInput, InputGroupAddon } from '@/components/ui/input-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Checkbox } from '@/components/ui/checkbox'
import { Item, ItemGroup, ItemHeader, ItemContent, ItemTitle, ItemActions } from '@/components/ui/item'
import { Plus, Trash2, Calculator } from 'lucide-react'
import type { AddOn, CustomService } from './types'
import { unitTypes } from './data'
import { calculateAddOnTotal, calculateAddOnGST } from './calculations'
import { useCurtainQuoteContext } from './context'

export function Step3AddonsServices() {
	const { quoteData, setQuoteData } = useCurtainQuoteContext()
	const addAddOn = () => {
		const newAddOn: AddOn = {
			id: Date.now().toString(),
			name: '',
			description: '',
			unitType: 'each',
			unitPrice: 0,
			quantity: 1,
			width: 0,
			height: 0,
			length: 0,
		}
		setQuoteData(prev => ({
			...prev,
			addOns: [...prev.addOns, newAddOn],
		}))
	}

	const updateAddOn = (addOnId: string, updates: Partial<AddOn>) => {
		setQuoteData(prev => ({
			...prev,
			addOns: prev.addOns.map(addOn => {
				if (addOn.id === addOnId) {
					const updatedAddOn = { ...addOn, ...updates }
					if (updates.unitType && updates.unitType !== addOn.unitType) {
						updatedAddOn.width = 0
						updatedAddOn.height = 0
						updatedAddOn.length = 0
					}
					return updatedAddOn
				}
				return addOn
			}),
		}))
	}

	const removeAddOn = (addOnId: string) => {
		setQuoteData(prev => ({
			...prev,
			addOns: prev.addOns.filter(addOn => addOn.id !== addOnId),
		}))
	}

	const addCustomService = () => {
		const newService: CustomService = {
			id: Date.now().toString(),
			name: '',
			description: '',
			price: 0,
		}
		setQuoteData(prev => ({
			...prev,
			customServices: [...prev.customServices, newService],
		}))
	}

	const updateCustomService = (serviceId: string, updates: Partial<CustomService>) => {
		setQuoteData(prev => ({
			...prev,
			customServices: prev.customServices.map(service =>
				service.id === serviceId ? { ...service, ...updates } : service,
			),
		}))
	}

	const removeCustomService = (serviceId: string) => {
		setQuoteData(prev => ({
			...prev,
			customServices: prev.customServices.filter(service => service.id !== serviceId),
		}))
	}

	return (
		<div className='space-y-6'>
			<Card>
				<CardHeader>
					<div className='flex justify-between items-center'>
						<CardTitle className='text-base'>Custom Services & Charges</CardTitle>
						<Button onClick={addCustomService} size='sm' className='flex items-center gap-2'>
							<Plus className='w-4 h-4' />
							<p className='hidden md:inline-flex'>Add Service</p>
						</Button>
					</div>
				</CardHeader>
				<CardContent className='space-y-4'>
					<ItemGroup>
						{quoteData.customServices.map(service => (
							<Item key={service.id} variant='outline' className='p-4'>
								<ItemHeader>
									<ItemTitle>Custom Service</ItemTitle>
									<ItemActions>
										<Button
											variant='outline'
											size='sm'
											onClick={() => removeCustomService(service.id)}
											className='text-red-600 hover:text-red-700'
										>
											<Trash2 className='w-4 h-4' />
										</Button>
									</ItemActions>
								</ItemHeader>
								<ItemContent className='space-y-4'>
									<FieldGroup className='grid grid-cols-1 md:grid-cols-2 gap-4'>
										<Field>
											<FieldLabel>Service Name *</FieldLabel>

											<Input
												value={service.name}
												onChange={e => updateCustomService(service.id, { name: e.target.value })}
												placeholder='e.g., Express Delivery, Installation'
											/>
										</Field>
										<Field>
											<FieldLabel>Price ($) *</FieldLabel>

											<Input
												type='number'
												step='0.01'
												min='0'
												value={service.price}
												onChange={e =>
													updateCustomService(service.id, {
														price: Number.parseFloat(e.target.value) || 0,
													})
												}
												placeholder='Enter price'
											/>
										</Field>
									</FieldGroup>
									<Field>
										<FieldLabel>Description</FieldLabel>
										<Textarea
											value={service.description}
											onChange={e =>
												updateCustomService(service.id, {
													description: e.target.value,
												})
											}
											placeholder='Optional description for the service'
										/>
									</Field>
								</ItemContent>
							</Item>
						))}
					</ItemGroup>
					{quoteData.customServices.length === 0 && (
						<div className='text-center py-8 text-muted-foreground'>No custom services added.</div>
					)}
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle className='text-base'>GST Configuration</CardTitle>
				</CardHeader>
				<CardContent className='space-y-4'>
					<Field orientation='horizontal'>
						<Checkbox
							id='gstEnabled'
							checked={quoteData.gstEnabled}
							onCheckedChange={checked =>
								setQuoteData(prev => ({
									...prev,
									gstEnabled: checked as boolean,
								}))
							}
						/>
						<FieldLabel htmlFor='gstEnabled'>Apply GST to this quote</FieldLabel>
					</Field>

					{quoteData.gstEnabled && (
						<Field>
							<FieldLabel htmlFor='gstRate'>GST Rate (%)</FieldLabel>
							<FieldContent>
								<Input
									id='gstRate'
									type='number'
									step='0.1'
									min='0'
									max='100'
									value={quoteData.gstRate}
									onChange={e =>
										setQuoteData(prev => ({
											...prev,
											gstRate: Number.parseFloat(e.target.value) || 0,
										}))
									}
									placeholder='Enter GST rate (e.g., 10)'
								/>
								<p className='text-sm text-muted-foreground'>
									GST will be calculated on the total amount after tax and discount
								</p>
							</FieldContent>
						</Field>
					)}
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<div className='flex justify-between items-center'>
						<CardTitle className='text-base'>Additional Items</CardTitle>
						<Button onClick={addAddOn} size='sm' className='flex items-center gap-2'>
							<Plus className='w-4 h-4' />
							<p className='hidden md:inline-flex'>Add Item</p>
						</Button>
					</div>
				</CardHeader>
				<CardContent className='space-y-4'>
					<ItemGroup>
						{quoteData.addOns.map(addOn => {
							const baseTotal =
								addOn.unitPrice *
								addOn.quantity *
								(addOn.unitType === 'sqm'
									? ((addOn.width || 0) / 1000) * ((addOn.height || 0) / 1000)
									: addOn.unitType === 'linear'
										? (addOn.length || 0) / 1000
										: 1)
							const gstAmount = calculateAddOnGST(addOn, quoteData.gstEnabled, quoteData.gstRate)
							const totalWithGST = calculateAddOnTotal(addOn, quoteData.gstEnabled, quoteData.gstRate)
							return (
								<Item key={addOn.id} variant='outline' className='p-4'>
									<ItemHeader>
										<ItemTitle>Custom Item</ItemTitle>
										<ItemActions>
											<Button
												variant='outline'
												size='sm'
												onClick={() => removeAddOn(addOn.id)}
												className='text-red-600 hover:text-red-700'
											>
												<Trash2 className='w-4 h-4' />
											</Button>
										</ItemActions>
									</ItemHeader>
									<ItemContent className='space-y-4'>
										<FieldGroup className='grid grid-cols-1 md:grid-cols-2 gap-4'>
											<Field>
												<FieldLabel>Item Name *</FieldLabel>
												<FieldContent>
													<Input
														value={addOn.name}
														onChange={e => updateAddOn(addOn.id, { name: e.target.value })}
														placeholder='Enter item name'
													/>
												</FieldContent>
											</Field>

											<Field>
												<FieldLabel>Unit Type</FieldLabel>
												<FieldContent>
													<Select
														value={addOn.unitType}
														onValueChange={value =>
															updateAddOn(addOn.id, {
																unitType: value as 'each' | 'sqm' | 'linear',
															})
														}
													>
														<SelectTrigger className='w-full'>
															<SelectValue />
														</SelectTrigger>
														<SelectContent>
															{unitTypes.map(type => (
																<SelectItem key={type} value={type}>
																	{type === 'each' ? 'Each' : type === 'sqm' ? 'Square Meter' : 'Linear Meter'}
																</SelectItem>
															))}
														</SelectContent>
													</Select>
												</FieldContent>
											</Field>
										</FieldGroup>

										{addOn.unitType === 'sqm' && (
											<FieldGroup className='grid grid-cols-1 md:grid-cols-4 gap-4'>
												<Field>
													<FieldLabel>Width</FieldLabel>
													<FieldContent>
														<Input
															type='number'
															step='0.01'
															min='0'
															value={addOn.width ?? 0}
															onChange={e =>
																updateAddOn(addOn.id, {
																	width: Number.parseFloat(e.target.value) || 0,
																})
															}
														/>
													</FieldContent>
												</Field>
												<Field>
													<FieldLabel>Height</FieldLabel>
													<FieldContent>
														<Input
															type='number'
															step='0.01'
															min='0'
															value={addOn.height || 0}
															onChange={e =>
																updateAddOn(addOn.id, {
																	height: Number.parseFloat(e.target.value) || 0,
																})
															}
														/>
													</FieldContent>
												</Field>

												<Field>
													<FieldLabel>Area</FieldLabel>
													<FieldContent>
														<InputGroup>
															<InputGroupAddon align='inline-start'>
																<Calculator />
															</InputGroupAddon>
															<InputGroupInput
																readOnly
																value={`${(((addOn.width ?? 0) / 1000) * ((addOn.height ?? 0) / 1000)).toFixed(2)} sqm`}
															/>
														</InputGroup>
													</FieldContent>
												</Field>
											</FieldGroup>
										)}

										{addOn.unitType === 'linear' && (
											<FieldGroup className='grid grid-cols-1 md:grid-cols-3 gap-4'>
												<Field>
													<FieldLabel>Length</FieldLabel>
													<FieldContent>
														<Input
															type='number'
															step='0.01'
															min='0'
															value={addOn.length || 0}
															onChange={e =>
																updateAddOn(addOn.id, {
																	length: Number.parseFloat(e.target.value) || 0,
																})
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
															<InputGroupInput readOnly value={`${(addOn.length || 0).toFixed(2)} linear m`} />
														</InputGroup>
													</FieldContent>
												</Field>
											</FieldGroup>
										)}

										<Field>
											<FieldLabel>Description</FieldLabel>
											<FieldContent>
												<Textarea
													value={addOn.description}
													onChange={e => updateAddOn(addOn.id, { description: e.target.value })}
													placeholder='Optional description'
												/>
											</FieldContent>
										</Field>

										<FieldGroup className='grid grid-cols-1 md:grid-cols-3 gap-4'>
											<Field>
												<FieldLabel>Unit Price ($)</FieldLabel>
												<FieldContent>
													<Input
														type='number'
														step='0.01'
														min='0'
														value={addOn.unitPrice}
														onChange={e =>
															updateAddOn(addOn.id, {
																unitPrice: Number.parseFloat(e.target.value) || 0,
															})
														}
													/>
												</FieldContent>
											</Field>

											<Field>
												<FieldLabel>Quantity</FieldLabel>
												<FieldContent>
													<Input
														type='number'
														min='1'
														value={addOn.quantity}
														onChange={e =>
															updateAddOn(addOn.id, {
																quantity: Number.parseInt(e.target.value) || 1,
															})
														}
													/>
												</FieldContent>
											</Field>

											<Field>
												<FieldLabel>Calculated Total</FieldLabel>
												<FieldContent>
													<InputGroup>
														<InputGroupInput readOnly value={`$${totalWithGST.toFixed(2)}`} />
													</InputGroup>
												</FieldContent>
											</Field>
										</FieldGroup>
										{quoteData.gstEnabled && gstAmount > 0 && (
											<div className='text-sm text-muted-foreground text-right'>
												Base: ${baseTotal.toFixed(2)} + GST: ${gstAmount.toFixed(2)}
											</div>
										)}
									</ItemContent>
								</Item>
							)
						})}
					</ItemGroup>

					{quoteData.addOns.length === 0 && (
						<div className='text-center py-8 text-muted-foreground'>No additional items added.</div>
					)}
				</CardContent>
			</Card>
		</div>
	)
}
