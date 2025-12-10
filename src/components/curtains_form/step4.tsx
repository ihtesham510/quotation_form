import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Field, FieldGroup, FieldLabel, FieldContent } from '@/components/ui/field'
import { InputGroup, InputGroupInput } from '@/components/ui/input-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Checkbox } from '@/components/ui/checkbox'
import {
	calculateSubtotalBeforeAll,
	calculateDiscount,
	calculateTotalGST,
	calculateTotal,
	calculateTotalMarkup,
} from './calculations'
import { useCurtainQuoteContext } from './context'

export function Step4PricingDiscounts() {
	const { setQuoteData, quoteData, productDatabase } = useCurtainQuoteContext()

	return (
		<div className='space-y-6'>
			<h3 className='text-lg font-semibold'>Pricing & Discounts</h3>

			<Card>
				<CardHeader>
					<CardTitle className='text-base'>Add Markup </CardTitle>
				</CardHeader>
				<CardContent className='space-y-4'>
					<Field orientation='horizontal'>
						<Checkbox
							id='markupEnabled'
							checked={quoteData.markupEnabled}
							onCheckedChange={checked =>
								setQuoteData(prev => ({
									...prev,
									markupEnabled: checked as boolean,
								}))
							}
						/>
						<FieldLabel htmlFor='markupEnabled'>Apply Markup to Products</FieldLabel>
					</Field>

					{quoteData.markupEnabled && (
						<FieldGroup className='grid grid-cols-1 md:grid-cols-3 gap-4'>
							<Field>
								<FieldLabel>Markup Type</FieldLabel>
								<FieldContent>
									<Select
										value={quoteData.markupType}
										onValueChange={(value: 'percentage' | 'fixed') =>
											setQuoteData(prev => ({ ...prev, markupType: value }))
										}
									>
										<SelectTrigger className='w-full'>
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value='percentage'>Percentage (%)</SelectItem>
											<SelectItem value='fixed'>Fixed Amount ($)</SelectItem>
										</SelectContent>
									</Select>
								</FieldContent>
							</Field>

							<Field>
								<FieldLabel>Markup Value {quoteData.markupType === 'percentage' ? '(%)' : '($)'}</FieldLabel>
								<FieldContent>
									<Input
										type='number'
										step={quoteData.markupType === 'percentage' ? '0.1' : '0.01'}
										min='0'
										value={quoteData.markupValue}
										onChange={e =>
											setQuoteData(prev => ({
												...prev,
												markupValue: Number.parseFloat(e.target.value) || 0,
											}))
										}
									/>
								</FieldContent>
							</Field>

							<Field>
								<FieldLabel>Total Markup</FieldLabel>
								<FieldContent>
									<InputGroup>
										<InputGroupInput
											readOnly
											value={`+$${calculateTotalMarkup(quoteData, productDatabase).toFixed(2)}`}
										/>
									</InputGroup>
								</FieldContent>
							</Field>
						</FieldGroup>
					)}
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle className='text-base'>Add Discount</CardTitle>
				</CardHeader>
				<CardContent className='space-y-4'>
					<FieldGroup className='grid grid-cols-1 md:grid-cols-3 gap-4'>
						<Field>
							<FieldLabel>Discount Type</FieldLabel>
							<FieldContent>
								<Select
									value={quoteData.discountType}
									onValueChange={(value: 'percentage' | 'fixed') =>
										setQuoteData(prev => ({ ...prev, discountType: value }))
									}
								>
									<SelectTrigger className='w-full'>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value='percentage'>Percentage (%)</SelectItem>
										<SelectItem value='fixed'>Fixed Amount ($)</SelectItem>
									</SelectContent>
								</Select>
							</FieldContent>
						</Field>

						<Field>
							<FieldLabel>Discount Value {quoteData.discountType === 'percentage' ? '(%)' : '($)'}</FieldLabel>
							<FieldContent>
								<Input
									type='number'
									step='0.01'
									min='0'
									max={quoteData.discountType === 'percentage' ? '100' : undefined}
									value={quoteData.discountValue}
									onChange={e =>
										setQuoteData(prev => ({
											...prev,
											discountValue: Number.parseFloat(e.target.value) || 0,
										}))
									}
								/>
							</FieldContent>
						</Field>

						<Field>
							<FieldLabel>Discount Amount</FieldLabel>
							<FieldContent>
								<InputGroup>
									<InputGroupInput readOnly value={`-$${calculateDiscount(quoteData, productDatabase).toFixed(2)}`} />
								</InputGroup>
							</FieldContent>
						</Field>
					</FieldGroup>

					<Field>
						<FieldLabel>Discount Reason</FieldLabel>
						<FieldContent>
							<Input
								value={quoteData.discountReason}
								onChange={e =>
									setQuoteData(prev => ({
										...prev,
										discountReason: e.target.value,
									}))
								}
								placeholder='Reason for discount (optional)'
							/>
						</FieldContent>
					</Field>
				</CardContent>
			</Card>

			<Card>
				<CardHeader>
					<CardTitle className='text-base'>Pricing Summary</CardTitle>
				</CardHeader>
				<CardContent>
					<div className='space-y-2'>
						<div className='flex justify-between'>
							<span>Subtotal:</span> {/* Updated label */}
							<span>${calculateSubtotalBeforeAll(quoteData, productDatabase).toFixed(2)}</span> {/* Updated function */}
						</div>
						{quoteData.markupEnabled && (
							<div className='flex justify-between text-green-600'>
								<span>Markup:</span>
								<span>
									+$
									{calculateTotalMarkup(quoteData, productDatabase).toFixed(2)}
								</span>
							</div>
						)}
						{quoteData.gstEnabled && (
							<div className='flex justify-between text-muted-foreground'>
								<span>Total GST ({quoteData.gstRate}%):</span>
								<span>${calculateTotalGST(quoteData, productDatabase).toFixed(2)}</span>
							</div>
						)}
						{quoteData.discountValue > 0 && (
							<div className='flex justify-between text-red-600'>
								<span>
									Discount ({quoteData.discountValue}
									{quoteData.discountType === 'fixed' ? '$' : '%'}):
								</span>
								<span>-${calculateDiscount(quoteData, productDatabase).toFixed(2)}</span>
							</div>
						)}
						<Separator />
						<div className='flex justify-between text-xl font-bold'>
							<span>Total:</span>
							<span>${calculateTotal(quoteData, productDatabase).toFixed(2)}</span>
						</div>
					</div>
				</CardContent>
			</Card>
		</div>
	)
}
