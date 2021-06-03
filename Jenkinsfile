pipeline {
    agent none

    options {
        buildDiscarder(logRotator(numToKeepStr:'100'))
    }

    environment {       
        //static vars
        gitCred    = 'BitBucket'
        ecrCredential = 'ecr:us-east-1:JenkinsAws'
        ecr_repo_base = '489768109466.dkr.ecr.us-east-1.amazonaws.com/com/highroads/'

        //global variables configured with values in the Jenkins admin
        developBranchVersion = "${env.develop_branch_version}"
        releaseBranchVersion = "${env.release_branch_version}"
        masterBranchVersion = "${env.master_branch_version}"
        gitBranch = "${env.BRANCH_NAME}"

    }

    stages {
        stage ('Build Dockerfile') {                
            agent { 
                label 'node-front-end' 
            }  
            steps {
                script { 
                    dir('jenkins-shared-libraries') {
                        git(
                            url: 'https://bitbucket.org/highroadsengineering/jenkins-shared-libraries.git',
                            credentialsId: 'BitBucket',
                            branch: "master"
                        )
                    }
                    release = getReleaseVersion()
                    sh 'printenv | sort'
                    def tag = "${env.BRANCH_NAME}-${release}-${env.BUILD_NUMBER}".toLowerCase()
                    if ("${env.BRANCH_NAME}" != 'develop')
                    {
                        tag="${env.BRANCH_NAME}-${env.BUILD_NUMBER}".toLowerCase()
                    }
                    def ecr_image_base = "${ecr_repo_base}${getGitRepoName()}"
                    withDockerRegistry(credentialsId: "${ecrCredential}", url: "https://${ecr_repo_base}${getGitRepoName()}") {
                        sh  "docker build --build-arg p2a_version=${release} -f Dockerfile -t ${tag} ."
                        sh  "docker tag ${tag}:latest ${ecr_image_base}:${tag}"
                        sh  "docker push ${ecr_image_base}:${tag}"
                        env.ecr_image = "${ecr_image_base}:${tag}"
                    }
                    withCredentials([usernamePassword(credentialsId: 'devops2highroads', passwordVariable: 'OAUTH_SECRET', usernameVariable: 'OAUTH_KEY')]) {                        
                        release = getReleaseVersion()
                        serviceName = getGitRepoName()
                        currentCommit = commitHashForBuild( currentBuild.rawBuild )
                        def args= " --Branch ${env.GIT_BRANCH} --ImageId ${env.ecr_image}  --Release ${release}  --ImageTable 'DockerImagesAndJiraTickets' --JiraIdTable JiraTicketDeployment --Commit ${currentCommit} --Service ${serviceName} -key ${OAUTH_KEY} -sec ${OAUTH_SECRET}"
                        sh "python3 ./jenkins-shared-libraries/scripts/add_image_and_tickets_to_dynamo_db.py ${args}" 
                    }
                }
            }
        }
        stage('Deploy BldInt') {  
            agent { 
                label 'codeDeploy' 
            }
            when {
                branch 'develop'
            }   
            steps {
                script {
                    def environment = "bldint"
                    def cluster = "p2a-buildInt-spot-cluster"
                    echo "Updating ECS Service for BuildInt"
                    dir('jenkins-shared-libraries') {
                        git(
                            url: 'https://bitbucket.org/highroadsengineering/jenkins-shared-libraries.git',
                            credentialsId: 'BitBucket',
                            branch: "master"
                        )
                    }
                    sh "python3 ./jenkins-shared-libraries/scripts/code-deploy-stop-deployment.py --deploymentGroup '${getGitRepoName()}-${environment}' --rollback 'False'"
                    def taskDefinition = sh(script: "python3 ./jenkins-shared-libraries/scripts/ecs-register-task-definition.py -c '${cluster}' -s '${getGitRepoName()}-${environment}' -i '${env.ecr_image}'", returnStdout: true)
                    sh "aws s3 cp s3://hr-devops-scripts-us-east-1-489768109466/ecs_services/${getGitRepoName()}/appspecs/appspec-${environment}.json appspec.json"
                    sh "python3 ./jenkins-shared-libraries/scripts/code-deploy-create-deployment.py --applicationName '${getGitRepoName()}' --deploymentGroup '${getGitRepoName()}-${environment}' --taskDefinition '${taskDefinition}'"
                }
            }
        }

        stage('Approval Devint') {            
            agent none
            when {
                branch 'develop'
            }   
            steps {
                input(message: 'Approve release to DevInt?', ok: 'Yes', 
                    parameters: [booleanParam(defaultValue: true, 
                    description: 'Approve release to DevInt',name: 'Approve?')]) 
            }
        }


        stage('Deploy DevInt') {  
            agent { 
                label 'codeDeploy' 
            }  
            when {
                branch 'develop'
                beforeAgent true
            }      
            steps {
                script {
                    def environment = "devint"
                    def cluster = "p2a-devInt-spot-cluster"
                    echo "Updating ECS Service for DevInt"
                    dir('jenkins-shared-libraries') {
                        git(
                            url: 'https://bitbucket.org/highroadsengineering/jenkins-shared-libraries.git',
                            credentialsId: 'BitBucket',
                            branch: "master"
                        )
                    }
                    sh "python3 ./jenkins-shared-libraries/scripts/code-deploy-stop-deployment.py --deploymentGroup '${getGitRepoName()}-${environment}' --rollback 'False'"
                    def taskDefinition = sh(script: "python3 ./jenkins-shared-libraries/scripts/ecs-register-task-definition.py -c '${cluster}' -s '${getGitRepoName()}-${environment}' -i '${env.ecr_image}'", returnStdout: true)
                    sh "aws s3 cp s3://hr-devops-scripts-us-east-1-489768109466/ecs_services/${getGitRepoName()}/appspecs/appspec-${environment}.json appspec.json"
                    sh "python3 ./jenkins-shared-libraries/scripts/code-deploy-create-deployment.py --applicationName '${getGitRepoName()}' --deploymentGroup '${getGitRepoName()}-${environment}' --taskDefinition '${taskDefinition}'"
                }
            }
        }

        stage('Deploy BldStb') {   
            agent { 
                label 'codeDeploy' 
            }  
            when {
                expression {"${env.BRANCH_NAME}" == 'Release-' + "${env.test_release_version}"}
                beforeAgent true
            }     
            steps {
                script {
                    def environment = "bldstb"
                    def cluster = "p2a-buildstb-spot-cluster"
                    echo "Updating ECS Service for bldstb"
                    dir('jenkins-shared-libraries') {
                        git(
                            url: 'https://bitbucket.org/highroadsengineering/jenkins-shared-libraries.git',
                            credentialsId: 'BitBucket',
                            branch: "master"
                        )
                    }
                    sh "python3 ./jenkins-shared-libraries/scripts/code-deploy-stop-deployment.py --deploymentGroup '${getGitRepoName()}-${environment}' --rollback 'False'"
                    def taskDefinition = sh(script: "python3 ./jenkins-shared-libraries/scripts/ecs-register-task-definition.py -c '${cluster}' -s '${getGitRepoName()}-${environment}' -i '${env.ecr_image}'", returnStdout: true)
                    sh "aws s3 cp s3://hr-devops-scripts-us-east-1-489768109466/ecs_services/${getGitRepoName()}/appspecs/appspec-${environment}.json appspec.json"
                    sh "python3 ./jenkins-shared-libraries/scripts/code-deploy-create-deployment.py --applicationName '${getGitRepoName()}' --deploymentGroup '${getGitRepoName()}-${environment}' --taskDefinition '${taskDefinition}'"
                }
            }
        }


        stage('Approval Test') {            
            agent none
            when {
                expression {"${env.BRANCH_NAME}" == 'Release-' + "${env.test_release_version}"}
            }
            steps {
                input(message: 'Approve release to Test?', ok: 'Yes', 
                    parameters: [booleanParam(defaultValue: true, 
                    description: 'Approve release to Test',name: 'Approve?')]) 
            }
        }


        stage('Deploy Test') {  
            agent { 
                label 'codeDeploy' 
            }  
            when {
                expression {"${env.BRANCH_NAME}" == 'Release-' + "${env.test_release_version}"}
                beforeAgent true
            }     
            steps {
                script {
                    def environment = "test"
                    def cluster = "p2a-test-fargate-cluster"
                    echo "Updating ECS Service for test"
                    dir('jenkins-shared-libraries') {
                        git(
                            url: 'https://bitbucket.org/highroadsengineering/jenkins-shared-libraries.git',
                            credentialsId: 'BitBucket',
                            branch: "master"
                        )
                    }
                    sh "python3 ./jenkins-shared-libraries/scripts/code-deploy-stop-deployment.py --deploymentGroup '${getGitRepoName()}-${environment}' --rollback 'False'"
                    def taskDefinition = sh(script: "python3 ./jenkins-shared-libraries/scripts/ecs-register-task-definition.py -c '${cluster}' -s '${getGitRepoName()}-${environment}' -i '${env.ecr_image}'", returnStdout: true)
                    sh "aws s3 cp s3://hr-devops-scripts-us-east-1-489768109466/ecs_services/${getGitRepoName()}/appspecs/appspec-${environment}.json appspec.json"
                    sh "python3 ./jenkins-shared-libraries/scripts/code-deploy-create-deployment.py --applicationName '${getGitRepoName()}' --deploymentGroup '${getGitRepoName()}-${environment}' --taskDefinition '${taskDefinition}'"
                }
            }
        }

        stage('Approval Sandbox') {            
            agent none
            when {
                expression {"${env.BRANCH_NAME}" == 'Release-' + "${env.test_release_version}"}
            }
            steps {
                input(message: 'Approve release to Sandbox?', ok: 'Yes', 
                    parameters: [booleanParam(defaultValue: true, 
                    description: 'Approve release to Sandbox',name: 'Approve?')]) 
            }
        }

        stage('Deploy Sandbox') {  
            agent { 
                label 'codeDeploy' 
            }  
            when {
                expression {"${env.BRANCH_NAME}" == 'Release-' + "${env.test_release_version}"}
                beforeAgent true
            }     
            steps {
                script {
                    def environment = "sandbox"
                    def cluster = "p2a-sandbox-spot-cluster"
                    echo "Updating ECS Service for bldstb"
                    dir('jenkins-shared-libraries') {
                        git(
                            url: 'https://bitbucket.org/highroadsengineering/jenkins-shared-libraries.git',
                            credentialsId: 'BitBucket',
                            branch: "master"
                        )
                    }
                    sh "python3 ./jenkins-shared-libraries/scripts/code-deploy-stop-deployment.py --deploymentGroup '${getGitRepoName()}-${environment}' --rollback 'False'"
                    def taskDefinition = sh(script: "python3 ./jenkins-shared-libraries/scripts/ecs-register-task-definition.py -c '${cluster}' -s '${getGitRepoName()}-${environment}' -i '${env.ecr_image}'", returnStdout: true)
                    sh "aws s3 cp s3://hr-devops-scripts-us-east-1-489768109466/ecs_services/${getGitRepoName()}/appspecs/appspec-${environment}.json appspec.json"
                    sh "python3 ./jenkins-shared-libraries/scripts/code-deploy-create-deployment.py --applicationName '${getGitRepoName()}' --deploymentGroup '${getGitRepoName()}-${environment}' --taskDefinition '${taskDefinition}'"
                }
            }
        }

        stage('Deploy BldHot') {  
            agent { label 'codeDeploy' }      
            when {
                expression {"${env.BRANCH_NAME}" == 'Release-' + "${env.prod_release_version}"}
                beforeAgent true
            }   
            steps {
                script {
                    def environment = "bldhot"
                    def cluster = "p2a-buildhot-spot-cluster"
                    echo "Updating ECS Service for bldhot"
                    dir('jenkins-shared-libraries') {
                        git(
                            url: 'https://bitbucket.org/highroadsengineering/jenkins-shared-libraries.git',
                            credentialsId: 'BitBucket',
                            branch: "master"
                        )
                    }
                    sh "python3 ./jenkins-shared-libraries/scripts/code-deploy-stop-deployment.py --deploymentGroup '${getGitRepoName()}-${environment}' --rollback 'False'"
                    def taskDefinition = sh(script: "python3 ./jenkins-shared-libraries/scripts/ecs-register-task-definition.py -c '${cluster}' -s '${getGitRepoName()}-${environment}' -i '${env.ecr_image}'", returnStdout: true)
                    sh "aws s3 cp s3://hr-devops-scripts-us-east-1-489768109466/ecs_services/${getGitRepoName()}/appspecs/appspec-${environment}.json appspec.json"
                    sh "python3 ./jenkins-shared-libraries/scripts/code-deploy-create-deployment.py --applicationName '${getGitRepoName()}' --deploymentGroup '${getGitRepoName()}-${environment}' --taskDefinition '${taskDefinition}'"
                }
            }
        }

        stage('Approval Stage') {            
            agent none
            when {
                expression {"${env.BRANCH_NAME}" == 'Release-' + "${env.prod_release_version}"}
                beforeAgent true
            }   
            steps {
                input(message: 'Approve release to Stage?', ok: 'Yes', 
                    parameters: [booleanParam(defaultValue: true, 
                    description: 'Approve release to Stage',name: 'Approve?')]) 
            }
        }

        stage('Deploy Stage') {  
            agent { 
                label 'codeDeploy' 
            }    
            when {
                expression {"${env.BRANCH_NAME}" == 'Release-' + "${env.prod_release_version}"}
                beforeAgent true
            }   
            steps {      
                script {
                    def environment = "stage"
                    def cluster = "p2a-stage-spot-cluster"
                    echo "Updating ECS Service for stage"
                    dir('jenkins-shared-libraries') {
                        git(
                            url: 'https://bitbucket.org/highroadsengineering/jenkins-shared-libraries.git',
                            credentialsId: 'BitBucket',
                            branch: "master"
                        )
                    }
                    sh "python3 ./jenkins-shared-libraries/scripts/code-deploy-stop-deployment.py --deploymentGroup '${getGitRepoName()}-${environment}' --rollback 'False'"
                    def taskDefinition = sh(script: "python3 ./jenkins-shared-libraries/scripts/ecs-register-task-definition.py -c '${cluster}' -s '${getGitRepoName()}-${environment}' -i '${env.ecr_image}'", returnStdout: true)
                    sh "aws s3 cp s3://hr-devops-scripts-us-east-1-489768109466/ecs_services/${getGitRepoName()}/appspecs/appspec-${environment}.json appspec.json"
                    sh "python3 ./jenkins-shared-libraries/scripts/code-deploy-create-deployment.py --applicationName '${getGitRepoName()}' --deploymentGroup '${getGitRepoName()}-${environment}' --taskDefinition '${taskDefinition}'"
                }
            }
        }


        stage('Approval Prod') {            
            agent none
            when {
                expression {"${env.BRANCH_NAME}" == 'Release-' + "${env.prod_release_version}"}
                beforeAgent true
            }   
            steps {
                input(message: 'Approve release to Production?', ok: 'Yes', 
                    parameters: [booleanParam(defaultValue: true, 
                    description: 'Approve release to Production',name: 'Approve?')]) 
            }
        }


        stage('Deploy Prod') {  
            agent { 
                label 'codeDeploy' 
            }    
            when {
                expression {"${env.BRANCH_NAME}" == 'Release-' + "${env.prod_release_version}"}   
            }    
            steps {
                script {
                    def environment = "prod"
                    def cluster = "p2a-prod-fargate-cluster"
                    echo "Updating ECS Service for prod"
                    dir('jenkins-shared-libraries') {
                        git(
                            url: 'https://bitbucket.org/highroadsengineering/jenkins-shared-libraries.git',
                            credentialsId: 'BitBucket',
                            branch: "master"
                        )
                    }
                    sh "python3 ./jenkins-shared-libraries/scripts/code-deploy-stop-deployment.py --deploymentGroup '${getGitRepoName()}-${environment}' --rollback 'False'"
                    def taskDefinition = sh(script: "python3 ./jenkins-shared-libraries/scripts/ecs-register-task-definition.py -c '${cluster}' -s '${getGitRepoName()}-${environment}' -i '${env.ecr_image}'", returnStdout: true)
                    sh "aws s3 cp s3://hr-devops-scripts-us-east-1-489768109466/ecs_services/${getGitRepoName()}/appspecs/appspec-${environment}.json appspec.json"
                    sh "python3 ./jenkins-shared-libraries/scripts/code-deploy-create-deployment.py --applicationName '${getGitRepoName()}' --deploymentGroup '${getGitRepoName()}-${environment}' --taskDefinition '${taskDefinition}'"
                }
            }
        }

        stage('Approval Hotfix') {            
            agent none
            when {
                expression {"${env.BRANCH_NAME}" == 'Release-' + "${env.hotfix_version}"}
            }
            steps {
                input(message: 'Approve hotfix release to Production?', ok: 'Yes', 
                    parameters: [booleanParam(defaultValue: true, 
                    description: 'Approve release to Production',name: 'Approve?')]) 
            }
        }


        stage('Deploy Prod for Hotfix') {  
            agent { 
                label 'codeDeploy' 
            }    
            when {
                beforeAgent true
                expression {"${env.BRANCH_NAME}" == 'Release-' + "${env.hotfix_version}"}
            }    
            steps {
                script {
                    def environment = "prod"
                    def cluster = "p2a-prod-fargate-cluster"
                    echo "Updating ECS Service for prod"
                    dir('jenkins-shared-libraries') {
                        git(
                            url: 'https://bitbucket.org/highroadsengineering/jenkins-shared-libraries.git',
                            credentialsId: 'BitBucket',
                            branch: "master"
                        )
                    }
                    sh "python3 ./jenkins-shared-libraries/scripts/code-deploy-stop-deployment.py --deploymentGroup '${getGitRepoName()}-${environment}' --rollback 'False'"
                    def taskDefinition = sh(script: "python3 ./jenkins-shared-libraries/scripts/ecs-register-task-definition.py -c '${cluster}' -s '${getGitRepoName()}-${environment}' -i '${env.ecr_image}'", returnStdout: true)
                    sh "aws s3 cp s3://hr-devops-scripts-us-east-1-489768109466/ecs_services/${getGitRepoName()}/appspecs/appspec-${environment}.json appspec.json"
                    sh "python3 ./jenkins-shared-libraries/scripts/code-deploy-create-deployment.py --applicationName '${getGitRepoName()}' --deploymentGroup '${getGitRepoName()}-${environment}' --taskDefinition '${taskDefinition}'"
                }
            }
        }

    }
}