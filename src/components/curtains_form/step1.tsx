import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Field, FieldGroup, FieldLabel, FieldContent, FieldError } from '@/components/ui/field'
import { useCurtainQuoteContext } from './context'

export function Step1CustomerInfo() {
	const { quoteData, setQuoteData, errors } = useCurtainQuoteContext()

	return (
		<div className='space-y-6'>
			<FieldGroup className='grid grid-cols-1 md:grid-cols-2 gap-4'>
				<Field data-invalid={!!errors.customerName}>
					<FieldLabel htmlFor='customerName'>Customer Name *</FieldLabel>
					<FieldContent>
						<Input
							id='customerName'
							value={quoteData.customer.name}
							onChange={e =>
								setQuoteData(prev => ({
									...prev,
									customer: { ...prev.customer, name: e.target.value },
								}))
							}
							aria-invalid={!!errors.customerName}
						/>
						<FieldError errors={errors.customerName ? [{ message: errors.customerName }] : undefined} />
					</FieldContent>
				</Field>

				<Field data-invalid={!!errors.customerEmail}>
					<FieldLabel htmlFor='customerEmail'>Email *</FieldLabel>
					<FieldContent>
						<Input
							id='customerEmail'
							type='email'
							value={quoteData.customer.email}
							onChange={e =>
								setQuoteData(prev => ({
									...prev,
									customer: { ...prev.customer, email: e.target.value },
								}))
							}
							aria-invalid={!!errors.customerEmail}
						/>
						<FieldError errors={errors.customerEmail ? [{ message: errors.customerEmail }] : undefined} />
					</FieldContent>
				</Field>

				<Field data-invalid={!!errors.customerPhone}>
					<FieldLabel htmlFor='customerPhone'>Phone *</FieldLabel>
					<FieldContent>
						<Input
							id='customerPhone'
							value={quoteData.customer.phone}
							onChange={e =>
								setQuoteData(prev => ({
									...prev,
									customer: { ...prev.customer, phone: e.target.value },
								}))
							}
							aria-invalid={!!errors.customerPhone}
						/>
						<FieldError errors={errors.customerPhone ? [{ message: errors.customerPhone }] : undefined} />
					</FieldContent>
				</Field>

				<Field>
					<FieldLabel htmlFor='quoteDate'>Quote Date</FieldLabel>
					<FieldContent>
						<Input
							id='quoteDate'
							type='date'
							value={quoteData.quoteDate}
							onChange={e =>
								setQuoteData(prev => ({
									...prev,
									quoteDate: e.target.value,
								}))
							}
						/>
					</FieldContent>
				</Field>
			</FieldGroup>

			<Field>
				<FieldLabel htmlFor='customerAddress'>Customer Address</FieldLabel>
				<FieldContent>
					<Textarea
						id='customerAddress'
						value={quoteData.customer.address}
						onChange={e =>
							setQuoteData(prev => ({
								...prev,
								customer: { ...prev.customer, address: e.target.value },
							}))
						}
					/>
				</FieldContent>
			</Field>

			<Field>
				<FieldLabel htmlFor='projectAddress'>Project Address</FieldLabel>
				<FieldContent>
					<Textarea
						id='projectAddress'
						value={quoteData.customer.projectAddress}
						onChange={e =>
							setQuoteData(prev => ({
								...prev,
								customer: { ...prev.customer, projectAddress: e.target.value },
							}))
						}
					/>
				</FieldContent>
			</Field>
		</div>
	)
}
