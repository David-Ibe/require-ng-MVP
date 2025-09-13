#!/bin/bash

# ===========================================
# REQUIRE.NG DEPLOYMENT SCRIPT
# ===========================================

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
ENVIRONMENT=${1:-staging}
VERSION=${2:-latest}
DOCKER_REGISTRY=${DOCKER_REGISTRY:-"your-registry.com"}
PROJECT_NAME="requireng"

# Functions
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if required tools are installed
check_dependencies() {
    log_info "Checking dependencies..."
    
    if ! command -v docker &> /dev/null; then
        log_error "Docker is not installed"
        exit 1
    fi
    
    if ! command -v docker-compose &> /dev/null; then
        log_error "Docker Compose is not installed"
        exit 1
    fi
    
    if ! command -v kubectl &> /dev/null; then
        log_warning "kubectl is not installed (Kubernetes deployment will be skipped)"
    fi
    
    log_success "Dependencies check completed"
}

# Build Docker images
build_images() {
    log_info "Building Docker images..."
    
    # Build backend image
    log_info "Building backend image..."
    docker build -t ${DOCKER_REGISTRY}/${PROJECT_NAME}-backend:${VERSION} ./backend
    
    # Build frontend image
    log_info "Building frontend image..."
    docker build -t ${DOCKER_REGISTRY}/${PROJECT_NAME}-frontend:${VERSION} -f Dockerfile.frontend .
    
    log_success "Docker images built successfully"
}

# Push images to registry
push_images() {
    log_info "Pushing images to registry..."
    
    docker push ${DOCKER_REGISTRY}/${PROJECT_NAME}-backend:${VERSION}
    docker push ${DOCKER_REGISTRY}/${PROJECT_NAME}-frontend:${VERSION}
    
    log_success "Images pushed to registry"
}

# Deploy to Docker Compose
deploy_compose() {
    log_info "Deploying with Docker Compose..."
    
    # Create environment-specific compose file
    COMPOSE_FILE="docker-compose.${ENVIRONMENT}.yml"
    
    if [ ! -f "$COMPOSE_FILE" ]; then
        log_warning "Environment-specific compose file not found, using default"
        COMPOSE_FILE="docker-compose.yml"
    fi
    
    # Stop existing containers
    log_info "Stopping existing containers..."
    docker-compose -f $COMPOSE_FILE down
    
    # Start new containers
    log_info "Starting new containers..."
    docker-compose -f $COMPOSE_FILE up -d
    
    # Wait for services to be healthy
    log_info "Waiting for services to be healthy..."
    sleep 30
    
    # Check health
    check_health
    
    log_success "Docker Compose deployment completed"
}

# Deploy to Kubernetes
deploy_kubernetes() {
    log_info "Deploying to Kubernetes..."
    
    # Check if kubectl is available
    if ! command -v kubectl &> /dev/null; then
        log_warning "kubectl not available, skipping Kubernetes deployment"
        return
    fi
    
    # Apply Kubernetes manifests
    K8S_MANIFESTS="k8s/${ENVIRONMENT}"
    
    if [ -d "$K8S_MANIFESTS" ]; then
        log_info "Applying Kubernetes manifests..."
        kubectl apply -f $K8S_MANIFESTS/
        
        # Wait for deployment to be ready
        log_info "Waiting for deployment to be ready..."
        kubectl rollout status deployment/${PROJECT_NAME}-backend -n ${PROJECT_NAME}-${ENVIRONMENT}
        kubectl rollout status deployment/${PROJECT_NAME}-frontend -n ${PROJECT_NAME}-${ENVIRONMENT}
        
        log_success "Kubernetes deployment completed"
    else
        log_warning "Kubernetes manifests not found for environment: $ENVIRONMENT"
    fi
}

# Run database migrations
run_migrations() {
    log_info "Running database migrations..."
    
    if [ "$ENVIRONMENT" = "production" ]; then
        log_warning "Running migrations in production environment"
        read -p "Are you sure you want to continue? (y/N): " -n 1 -r
        echo
        if [[ ! $REPLY =~ ^[Yy]$ ]]; then
            log_info "Migrations skipped"
            return
        fi
    fi
    
    # Run migrations
    docker-compose exec backend npm run migrate
    
    log_success "Database migrations completed"
}

# Health check
check_health() {
    log_info "Performing health checks..."
    
    # Check backend health
    BACKEND_URL="http://localhost:5000/health"
    if curl -f $BACKEND_URL > /dev/null 2>&1; then
        log_success "Backend health check passed"
    else
        log_error "Backend health check failed"
        exit 1
    fi
    
    # Check frontend health
    FRONTEND_URL="http://localhost:3000"
    if curl -f $FRONTEND_URL > /dev/null 2>&1; then
        log_success "Frontend health check passed"
    else
        log_error "Frontend health check failed"
        exit 1
    fi
    
    log_success "All health checks passed"
}

# Rollback deployment
rollback() {
    log_info "Rolling back deployment..."
    
    # Get previous version
    PREVIOUS_VERSION=$(docker images --format "table {{.Tag}}" | grep ${PROJECT_NAME}-backend | head -2 | tail -1)
    
    if [ -z "$PREVIOUS_VERSION" ]; then
        log_error "No previous version found for rollback"
        exit 1
    fi
    
    log_info "Rolling back to version: $PREVIOUS_VERSION"
    
    # Update compose file with previous version
    sed -i "s/:${VERSION}/:${PREVIOUS_VERSION}/g" docker-compose.${ENVIRONMENT}.yml
    
    # Deploy previous version
    deploy_compose
    
    log_success "Rollback completed"
}

# Cleanup old images
cleanup() {
    log_info "Cleaning up old Docker images..."
    
    # Remove dangling images
    docker image prune -f
    
    # Remove old versions (keep last 3)
    docker images --format "table {{.Repository}}\t{{.Tag}}\t{{.CreatedAt}}" | \
    grep ${PROJECT_NAME} | \
    tail -n +4 | \
    awk '{print $1":"$2}' | \
    xargs -r docker rmi
    
    log_success "Cleanup completed"
}

# Main deployment function
main() {
    log_info "Starting deployment to $ENVIRONMENT environment with version $VERSION"
    
    # Check dependencies
    check_dependencies
    
    # Build images
    build_images
    
    # Push images (skip for local development)
    if [ "$ENVIRONMENT" != "local" ]; then
        push_images
    fi
    
    # Deploy based on environment
    case $ENVIRONMENT in
        "local"|"development")
            deploy_compose
            ;;
        "staging"|"production")
            deploy_compose
            deploy_kubernetes
            ;;
        *)
            log_error "Unknown environment: $ENVIRONMENT"
            exit 1
            ;;
    esac
    
    # Run migrations
    run_migrations
    
    # Health check
    check_health
    
    # Cleanup
    cleanup
    
    log_success "Deployment to $ENVIRONMENT completed successfully!"
}

# Handle script arguments
case "${1:-}" in
    "rollback")
        rollback
        ;;
    "health")
        check_health
        ;;
    "cleanup")
        cleanup
        ;;
    *)
        main
        ;;
esac
