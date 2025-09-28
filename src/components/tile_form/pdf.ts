import { PDFBuilder } from '@/lib/pdf'
import { PDFDocument } from 'pdf-lib'
import type { QuotationData } from './types'

export async function generateTileQuotePDF(data: QuotationData): Promise<Blob> {
	const doc = await PDFDocument.create()
	const builder = new PDFBuilder(doc)

	await builder.loadFonts()

	builder.drawTitle('TILE QUOTATION')
	builder.drawKeyValueBox('Quote Date', new Date().toLocaleDateString())

	builder.drawHeading('Customer Information')

	builder.drawKeyValueBox('Name', data.customerInfo.name)
	builder.drawKeyValueBox('Email', data.customerInfo.email)
	builder.drawKeyValueBox('Phone', data.customerInfo.phone)
	builder.drawKeyValueBox('Customer Address', data.customerInfo.customerAddress)

	if (data.customerInfo.projectAddress) {
		builder.drawKeyValueBox('Project Address', data.customerInfo.projectAddress)
	}

	builder.drawHeading('Material Selection')

	if (data.selections.materialItems.length === 0) {
		builder.drawInfoBox('No materials selected for this quote.')
	} else {
		const materialHeaders = ['Item', 'Material', 'Unit Value', 'Unit Price', 'Total']
		const materialRows: string[][] = []

		for (const item of data.selections.materialItems) {
			let itemTotal = 0
			let unitPrice = 0
			let basePrice = 0
			let details = []

			if (item.material) {
				basePrice = item.material.basePrice
				let effectivePrice = basePrice

				if (item.style) {
					effectivePrice *= item.style.multiplier
					details.push(`${item.style.name}`)
				}

				if (item.size) {
					const sizeData = item.size.size
					let sizePricing = 0

					switch (sizeData.type) {
						case 'linear_meter':
							sizePricing = sizeData.pricing
							details.push(`${item.size.name} - Linear Meter`)
							break
						case 'height_width':
							if (sizeData.price_type === 'fixed_price') {
								sizePricing = sizeData.pricing
							} else if (sizeData.price_type === 'multiplier') {
								effectivePrice *= sizeData.pricing
							}
							details.push(`${item.size.name} - ${sizeData.height}"×${sizeData.width}"`)
							break
						case 'custom':
							if (sizeData.price_type === 'fixed_price') {
								sizePricing = sizeData.pricing
							} else if (sizeData.price_type === 'multiplier') {
								effectivePrice *= sizeData.pricing
							}
							details.push(`${item.size.name} - Custom`)
							break
					}

					if (
						sizeData.type === 'linear_meter' ||
						(sizeData.type !== 'custom' && sizeData.price_type === 'fixed_price')
					) {
						effectivePrice += sizePricing
					}
				}

				if (item.finish) {
					effectivePrice += item.finish.premium
					details.push(`${item.finish.name}`)
				}

				unitPrice = effectivePrice
				itemTotal = effectivePrice * item.unit_value
			}

			materialRows.push([
				item.label,
				item.material?.name || 'N/A',
				item.unit_value.toString(),
				`$${unitPrice.toFixed(2)}`,
				`$${itemTotal.toFixed(2)}`,
			])

			if (details.length > 0) {
				materialRows.push([
					'',
					`- ${details.join(' • ')}`,
					'',
					basePrice > 0 ? `Base: $${basePrice.toFixed(2)}` : '',
					'',
				])
			}
		}

		const materialColumnWidths = [120, 160, 80, 80, 80]
		builder.drawTable(materialHeaders, materialRows, materialColumnWidths)
	}

	const hasAdditionalItems = data.addOns.customItems.length > 0 || data.addOns.customServices.length > 0

	if (hasAdditionalItems) {
		builder.drawHeading('Additional Items & Services')

		if (data.addOns.customItems.length > 0) {
			builder.drawSubheading('Custom Items')
			const itemHeaders = ['Item', 'Quantity', 'Unit Price', 'Total']
			const itemRows: string[][] = []

			for (const item of data.addOns.customItems) {
				const itemTotal = item.price * item.quantity
				let itemName = item.name

				if (item.measurement) {
					itemName += ` (${item.measurement} ${item.unit})`
				}

				itemRows.push([
					itemName,
					`${item.quantity} ${item.unit}`,
					`$${item.price.toFixed(2)}`,
					`$${itemTotal.toFixed(2)}`,
				])
			}

			const itemColumnWidths = [200, 80, 80, 80]
			builder.drawTable(itemHeaders, itemRows, itemColumnWidths)
		}

		if (data.addOns.customServices.length > 0) {
			builder.drawSubheading('Custom Services')
			const serviceHeaders = ['Service', 'Price']
			const serviceRows: string[][] = []

			for (const service of data.addOns.customServices) {
				serviceRows.push([service.name, `$${service.price.toFixed(2)}`])
			}

			const serviceColumnWidths = [350, 150]
			builder.drawTable(serviceHeaders, serviceRows, serviceColumnWidths)
		}
	}

	builder.drawHeading('Pricing Summary')

	builder.drawKeyValueBox('Materials Cost', `$${(data.pricing.materialCost + data.pricing.markupAmount).toFixed(2)}`)

	if (data.pricing.customItemsCost > 0) {
		builder.drawKeyValueBox('Custom Items', `$${data.pricing.customItemsCost.toFixed(2)}`)
	}

	if (data.pricing.customServicesCost > 0) {
		builder.drawKeyValueBox('Custom Services', `$${data.pricing.customServicesCost.toFixed(2)}`)
	}

	builder.drawKeyValueBox('Subtotal', `$${data.pricing.subtotal.toFixed(2)}`)

	if (data.pricingOptions.discount.enabled && data.pricing.discountAmount > 0) {
		builder.drawKeyValueBox(
			`Discount (${data.pricingOptions.discount.value}%)`,
			`-$${data.pricing.discountAmount.toFixed(2)}`,
		)

		builder.drawKeyValueBox('After Discount', `$${data.pricing.afterDiscount.toFixed(2)}`)
	}

	if (data.pricingOptions.gst.enabled && data.pricing.gstAmount > 0) {
		builder.drawKeyValueBox(`GST (${data.pricingOptions.gst.percentage}%)`, `$${data.pricing.gstAmount.toFixed(2)}`)

		const hasGSTBreakdown =
			data.pricing.breakdown.tileGST > 0 ||
			data.pricing.breakdown.customItemsGST > 0 ||
			data.pricing.breakdown.customServicesGST > 0

		if (hasGSTBreakdown) {
			const gstHeaders = ['GST Component', 'Amount']
			const gstRows: string[][] = []

			if (data.pricing.breakdown.tileGST > 0) {
				gstRows.push(['Tile GST', `$${data.pricing.breakdown.tileGST.toFixed(2)}`])
			}
			if (data.pricing.breakdown.customItemsGST > 0) {
				gstRows.push(['Custom Items GST', `$${data.pricing.breakdown.customItemsGST.toFixed(2)}`])
			}
			if (data.pricing.breakdown.customServicesGST > 0) {
				gstRows.push(['Custom Services GST', `$${data.pricing.breakdown.customServicesGST.toFixed(2)}`])
			}

			const gstColumnWidths = [250, 100]
			builder.drawTable(gstHeaders, gstRows, gstColumnWidths)
		}
	}

	builder.drawKeyValueBox('TOTAL', `$${data.pricing.finalTotal.toFixed(2)}`)

	builder.drawInfoBox('Thank you for choosing us for your tiling project!')

	const timestamp = `Generated on: ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}`
	builder.drawSmallText(timestamp)

	const pdfBytes = await doc.save()
	// @ts-ignore
	return new Blob([pdfBytes], { type: 'application/pdf' })
}
